"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

/**
 * PassageGallery — a tunnel of photos you glide through.
 *
 * Equivalent in behaviour to the React Bits Pro "Passage Gallery": product
 * captures are mounted on every surface of a receding corridor — walls, floor
 * and ceiling — the empty cells stay as a dark hairline grid, and the camera
 * cruises forward at a constant speed. It is implemented natively here because
 * that component ships only with a React Bits Pro licence.
 *
 * Engineering notes:
 *  - Plain canvas 2D. Perspective is one divide per corner; photos are mapped
 *    onto their surface quads with a two-triangle affine approximation, which is
 *    visually indistinguishable from texture mapping at these sizes.
 *  - Cell placement comes from a hash of the cell's absolute ring index, and
 *    photos are dealt from one continuous deterministic walk through the item
 *    list — so a tile keeps its image as it travels, the same capture never
 *    reappears in a neighbouring ring, and nothing re-renders React during the
 *    sequence.
 *  - Page scrolling is never hijacked. The tunnel cruises on its own; holding
 *    the pointer accelerates it. Clicking a photo aims the camera at that cell
 *    and dollies into it, and the lightbox settles in from that final frame —
 *    the tunnel itself is the transition. On a landing page, a component that
 *    swallows the wheel is a trap, not a feature.
 *  - prefers-reduced-motion gets one still frame, no cruising and no pointer
 *    lean. The photos remain reachable through the product links below the
 *    section, so no content depends on the animation.
 *  - The loop stops when the section is off-screen or the tab is hidden.
 */

export type PassageGalleryItem = {
  src: string;
  alt: string;
  title?: string;
  caption?: string;
};

type Point = [number, number];
type Quad = [Point, Point, Point, Point];
type ScreenRect = { left: number; top: number; width: number; height: number };
type Hovered = {
  key: number;
  item: PassageGalleryItem;
  index: number;
  rect: ScreenRect;
};

type PassageGalleryProps = {
  items: PassageGalleryItem[];
  /** Accent used for the centre glow and the hovered photo edge. Hex colours. */
  colors?: [string, string];
  backgroundColor?: string;
  /** Tiles across the floor and ceiling. */
  lanes?: number;
  /** Space between tiles as a fraction of a cell. */
  gap?: number;
  /** Share of wall cells holding a photo, 0..1. */
  photoFill?: number;
  /** Share of floor / ceiling cells holding a photo, 0..1. */
  floorFill?: number;
  lineOpacity?: number;
  fog?: number;
  /** Cruising speed in cells per second. */
  speed?: number;
  /** Speed multiplier while the pointer is held down. */
  boost?: number;
  /** How far the view leans toward the pointer. 0 disables it. */
  look?: number;
  /** Vertical field of view in degrees. */
  fov?: number;
  /** Brighten photos under the pointer and make them clickable. */
  hover?: boolean;
  paused?: boolean;
  /** Accessible label for the close control of the opened photo. */
  closeLabel?: string;
  /** Accessible label for the control that starts the tunnel sound. */
  soundEnableLabel?: string;
  /** Accessible label for the control that mutes it. */
  soundDisableLabel?: string;
  /** One-line prompt shown until the browser lets the corridor sound start. */
  soundHint?: string;
  className?: string;
  style?: CSSProperties;
};

/** Deterministic hash: the same cell always rolls the same value. */
function hash(a: number, b: number, c: number, d: number) {
  let h = 2166136261;
  h = Math.imul(h ^ a, 16777619);
  h = Math.imul(h ^ b, 16777619);
  h = Math.imul(h ^ c, 16777619);
  h = Math.imul(h ^ d, 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/**
 * A stride coprime with the item count. Walking the item list by this step
 * visits every image before repeating one, so a single ring never shows the
 * same capture twice; the deal carrying on across rings then keeps a repeat
 * from landing in the ring beside the original.
 */
function chooseStride(len: number, seed: number) {
  if (len <= 2) return 1;
  let stride = 1 + (Math.floor(seed * (len - 1)) % (len - 1));
  while (gcd(stride, len) !== 1) {
    stride = (stride % (len - 1)) + 1;
  }
  return stride;
}

function hexToRgb(hex: string): [number, number, number] {
  const raw = hex.replace("#", "");
  const full =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw;
  const n = Number.parseInt(full, 16);
  if (!Number.isFinite(n) || full.length !== 6) return [34, 199, 232];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function pointInQuad(x: number, y: number, quad: Quad) {
  let positive = 0;
  let negative = 0;
  for (let i = 0; i < 4; i++) {
    const a = quad[i];
    const b = quad[(i + 1) % 4];
    const side =
      (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    if (side > 0) positive++;
    else if (side < 0) negative++;
    if (positive > 0 && negative > 0) return false;
  }
  return true;
}

function quadRect(quad: Quad): ScreenRect {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of quad) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return { left: minX, top: minY, width: maxX - minX, height: maxY - minY };
}

type SoundRig = {
  setActive: (active: boolean) => void;
  hoverTick: () => void;
  enter: () => void;
  open: () => void;
  boost: (on: boolean) => void;
  dispose: () => void;
};

/**
 * Synthesised corridor sound, created only from a user click so it satisfies
 * autoplay policy. The palette is deliberately filmic-futuristic rather than
 * organ-like: a high, airy pad of detuned glass sines drifting through a slowly
 * opening filter and bright stereo dust above it. The bed sits low in the mix —
 * a quiet room tone, not a soundtrack — and there is no sustained bass tone
 * anywhere, so it can never read as a speaker hum. Touches and speed ticks are
 * soft glass clicks; entering the corridor plays a gentle four-note bloom, and
 * diving into a capture is the one loud moment: a riser sucks the air in, a
 * short pitched impact lands as the cell fills the frame, and struck glass
 * rings through the panel opening. Everything is oscillators, noise and
 * filters — no audio assets — and a gentle compressor keeps the mix glued.
 */
function createSoundRig(): SoundRig | null {
  const Ctor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;

  const ctx = new Ctor();

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.knee.value = 22;
  comp.ratio.value = 4;
  comp.attack.value = 0.006;
  comp.release.value = 0.32;
  comp.connect(ctx.destination);

  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(comp);

  // Cathedral space: a stereo impulse of dark, slowly decaying noise.
  const impulseLength = Math.floor(ctx.sampleRate * 2.6);
  const impulse = ctx.createBuffer(2, impulseLength, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < impulseLength; i++) {
      const t = i / impulseLength;
      lp = 0.86 * lp + 0.14 * (Math.random() * 2 - 1);
      data[i] = lp * Math.pow(1 - t, 2.6);
    }
  }
  const reverb = ctx.createConvolver();
  reverb.buffer = impulse;
  const reverbGain = ctx.createGain();
  reverbGain.gain.value = 0.5;
  const reverbSend = ctx.createGain();
  reverbSend.gain.value = 1;
  reverbSend.connect(reverb);
  reverb.connect(reverbGain);
  reverbGain.connect(master);

  const voices: OscillatorNode[] = [];
  const startVoice = (osc: OscillatorNode) => {
    osc.start();
    voices.push(osc);
  };

  // Glass pad: a high, open Cadd9 shimmer voicing. The 170 Hz high-pass paired
  // with a C4 floor keeps every sustained note above the woozy lower-mid band,
  // so the bed can never read as a speaker hum.
  const padBus = ctx.createGain();
  padBus.gain.value = 0.75;
  const padHigh = ctx.createBiquadFilter();
  padHigh.type = "highpass";
  padHigh.frequency.value = 170;
  padHigh.Q.value = 0.55;
  const padFilter = ctx.createBiquadFilter();
  padFilter.type = "lowpass";
  padFilter.frequency.value = 1400;
  padFilter.Q.value = 0.45;
  const padDry = ctx.createGain();
  padDry.gain.value = 0.6;
  const padWet = ctx.createGain();
  padWet.gain.value = 0.55;
  padBus.connect(padHigh);
  padHigh.connect(padFilter);
  padFilter.connect(padDry);
  padDry.connect(master);
  padFilter.connect(padWet);
  padWet.connect(reverbSend);

  const chord: Array<[number, number, number]> = [
    [261.63, 0.015, -0.5], // C4 — pad floor, deliberately above the hum band
    [329.63, 0.015, 0.48], // E4
    [493.88, 0.012, -0.18], // B4
    [523.25, 0.011, 0.62], // C5
    [659.25, 0.009, 0.12], // E5
    [783.99, 0.0065, -0.4], // G5
  ];
  for (const [freq, level, pan] of chord) {
    const voice = ctx.createGain();
    voice.gain.value = level;
    let panner: StereoPannerNode | null = null;
    if (typeof ctx.createStereoPanner === "function") {
      panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      voice.connect(panner);
      panner.connect(padBus);
    } else {
      voice.connect(padBus);
    }
    // Two sines a few cents apart give each note a slow crystal beat instead
    // of the lockstep thickness that made the old chord hum.
    for (const detune of [-5, 5]) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const half = ctx.createGain();
      half.gain.value = 0.5;
      osc.connect(half);
      half.connect(voice);
      startVoice(osc);
    }
    // Every note breathes and drifts on its own clock.
    const breath = ctx.createOscillator();
    breath.type = "sine";
    breath.frequency.value = 0.03 + Math.random() * 0.06;
    const breathDepth = ctx.createGain();
    breathDepth.gain.value = level * 0.35;
    breath.connect(breathDepth);
    breathDepth.connect(voice.gain);
    startVoice(breath);
    if (panner) {
      const drift = ctx.createOscillator();
      drift.type = "sine";
      drift.frequency.value = 0.008 + Math.random() * 0.012;
      const driftDepth = ctx.createGain();
      driftDepth.gain.value = 0.15;
      drift.connect(driftDepth);
      driftDepth.connect(panner.pan);
      startVoice(drift);
    }
  }

  // The filter itself is the slow tide: 750 Hz to 2050 Hz over ~48 seconds.
  const padTide = ctx.createOscillator();
  padTide.type = "sine";
  padTide.frequency.value = 0.021;
  const padTideDepth = ctx.createGain();
  padTideDepth.gain.value = 650;
  padTide.connect(padTideDepth);
  padTideDepth.connect(padFilter.frequency);
  startVoice(padTide);

  // Shimmer: two quiet high sines, spread wide and trembling independently.
  const shimmerGain = ctx.createGain();
  shimmerGain.gain.value = 0.0045;
  const shimmerA = ctx.createOscillator();
  shimmerA.type = "sine";
  shimmerA.frequency.value = 1318.51;
  const shimmerB = ctx.createOscillator();
  shimmerB.type = "sine";
  shimmerB.frequency.value = 1975.53;
  const shimmerBLevel = ctx.createGain();
  shimmerBLevel.gain.value = 0.55;
  shimmerA.connect(shimmerGain);
  shimmerB.connect(shimmerBLevel);
  shimmerBLevel.connect(shimmerGain);
  const shimmerWet = ctx.createGain();
  shimmerWet.gain.value = 0.85;
  shimmerGain.connect(shimmerWet);
  shimmerWet.connect(reverbSend);
  if (typeof ctx.createStereoPanner === "function") {
    const panner = ctx.createStereoPanner();
    const panLfo = ctx.createOscillator();
    panLfo.type = "sine";
    panLfo.frequency.value = 0.013;
    const panDepth = ctx.createGain();
    panDepth.gain.value = 0.4;
    panLfo.connect(panDepth);
    panDepth.connect(panner.pan);
    shimmerGain.connect(panner);
    panner.connect(master);
    startVoice(panLfo);
  } else {
    shimmerGain.connect(master);
  }
  const trem = ctx.createOscillator();
  trem.type = "sine";
  trem.frequency.value = 0.05;
  const tremDepth = ctx.createGain();
  tremDepth.gain.value = 0.002;
  trem.connect(tremDepth);
  tremDepth.connect(shimmerGain.gain);
  startVoice(shimmerA);
  startVoice(shimmerB);
  startVoice(trem);

  // Bright noise reused by the air bed and the click transients. Flat
  // spectrum on purpose: the old low-passed noise had nothing left above
  // 5 kHz, so the air layer came out silent.
  const noiseLength = Math.floor(ctx.sampleRate * 3);
  const noiseBuffer = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
  const noise = noiseBuffer.getChannelData(0);
  for (let i = 0; i < noiseLength; i++) {
    noise[i] = (Math.random() * 2 - 1) * 0.7;
  }

  // Air: high stereo dust above the pad, breathing very slowly. It sits above
  // 4.8 kHz so it reads as space, not as room noise.
  const airHigh = ctx.createBiquadFilter();
  airHigh.type = "highpass";
  airHigh.frequency.value = 4800;
  airHigh.Q.value = 0.5;
  const airGain = ctx.createGain();
  airGain.gain.value = 0.0065;
  airHigh.connect(airGain);
  airGain.connect(master);
  const airWet = ctx.createGain();
  airWet.gain.value = 0.6;
  airGain.connect(airWet);
  airWet.connect(reverbSend);
  const air = ctx.createBufferSource();
  air.buffer = noiseBuffer;
  air.loop = true;
  air.connect(airHigh);
  air.start();
  const airBreath = ctx.createOscillator();
  airBreath.type = "sine";
  airBreath.frequency.value = 0.037;
  const airBreathDepth = ctx.createGain();
  airBreathDepth.gain.value = 0.0022;
  airBreath.connect(airBreathDepth);
  airBreathDepth.connect(airGain.gain);
  startVoice(airBreath);

  let lastTick = -1;
  let closed = false;
  let active = false;

  // A glass click: a bright, short band-passed noise transient.
  const click = (level: number, lo: number, hi: number, decay: number) => {
    const at = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = lo + Math.random() * (hi - lo);
    bp.Q.value = 1.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    src.connect(bp);
    bp.connect(g);
    if (typeof ctx.createStereoPanner === "function") {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.random() * 0.9 - 0.45;
      g.connect(panner);
      panner.connect(master);
    } else {
      g.connect(master);
    }
    src.start(at, Math.random() * 0.4, 0.06);
    src.stop(at + 0.08);
  };

  // Sub swell: a low sine that rises and falls away — a floor drop every few
  // seconds, never a sustained tone.
  const pulse = (at: number) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(60, at);
    osc.frequency.exponentialRampToValueAtTime(34, at + 2.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.03, at + 0.38);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 2.6);
    osc.connect(g);
    g.connect(master);
    const wet = ctx.createGain();
    wet.gain.value = 0.25;
    g.connect(wet);
    wet.connect(reverbSend);
    osc.start(at);
    osc.stop(at + 2.7);
  };

  // Glass ping: a single high note with a long, wet tail, panned at random.
  const pings = [1567.98, 1760, 2093, 2349.32, 2637.02];
  const ping = (at: number) => {
    const freq = pings[Math.floor(Math.random() * pings.length)];
    const level = 0.005 + Math.random() * 0.0025;
    const life = 0.8 + Math.random() * 0.6;
    for (const [partial, amp] of [[1, 1], [2, 0.15]] as const) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq * partial;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(level * amp, at + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, at + life);
      osc.connect(g);
      if (typeof ctx.createStereoPanner === "function") {
        const panner = ctx.createStereoPanner();
        panner.pan.value = Math.random() * 1.5 - 0.75;
        g.connect(panner);
        panner.connect(master);
        g.connect(reverbSend);
      } else {
        g.connect(master);
        g.connect(reverbSend);
      }
      osc.start(at);
      osc.stop(at + life + 0.05);
    }
  };

  // The two sparse layers run on loose timers; they sleep while the corridor
  // is off screen and pick up again when it returns to view.
  let pulseTimer = 0;
  let pingTimer = 0;
  const queuePulse = (delay: number) => {
    pulseTimer = window.setTimeout(() => {
      if (closed) return;
      if (active) pulse(ctx.currentTime + 0.05);
      queuePulse(5200 + Math.random() * 3000);
    }, delay);
  };
  const queuePing = (delay: number) => {
    pingTimer = window.setTimeout(() => {
      if (closed) return;
      if (active) ping(ctx.currentTime + 0.05);
      queuePing(3800 + Math.random() * 3200);
    }, delay);
  };
  queuePulse(1800);
  queuePing(1400);

  // Warp ticks while the corridor is pushed: quick glass ticks in a light
  // rhythm, every fourth one a step higher.
  let tickTimer = 0;
  let tickCount = 0;
  const ticksOn = () => {
    if (tickTimer) return;
    tickTimer = window.setInterval(() => {
      tickCount++;
      const accent = tickCount % 4 === 0;
      click(accent ? 0.016 : 0.012, accent ? 3000 : 2600, accent ? 4400 : 3800, 0.05);
    }, 150);
  };
  const ticksOff = () => {
    if (!tickTimer) return;
    window.clearInterval(tickTimer);
    tickTimer = 0;
  };

  // Broadband noise for the crossing rush — the click source is tiny and
  // tuned for transients, this one is a smooth sweep.
  const warpLength = Math.floor(ctx.sampleRate * 2);
  const warpBuffer = ctx.createBuffer(1, warpLength, ctx.sampleRate);
  const warpNoise = warpBuffer.getChannelData(0);
  for (let i = 0; i < warpLength; i++) {
    warpNoise[i] = (Math.random() * 2 - 1) * 0.8;
  }

  // Struck glass note used by the entrance bloom and the dive chime.
  const glass = (
    freq: number,
    at: number,
    level: number,
    duration: number,
    pan = 0,
  ) => {
    for (const [partial, amp] of [[1, 1], [2, 0.14]] as const) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq * partial;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(level * amp, at + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      osc.connect(g);
      if (typeof ctx.createStereoPanner === "function") {
        const panner = ctx.createStereoPanner();
        panner.pan.value = pan;
        g.connect(panner);
        panner.connect(master);
        g.connect(reverbSend);
      } else {
        g.connect(master);
        g.connect(reverbSend);
      }
      osc.start(at);
      osc.stop(at + duration + 0.05);
    }
  };

  return {
    setActive(next) {
      if (closed || next === active) return;
      active = next;
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setTargetAtTime(next ? 0.9 : 0, t, next ? 0.6 : 0.3);
      if (next && ctx.state === "suspended") {
        // A blocked resume simply leaves the rig silent until the next real
        // gesture; it must not surface as an unhandled rejection.
        ctx.resume().catch(() => {});
      }
    },
    hoverTick() {
      if (!active || closed) return;
      const t = ctx.currentTime;
      if (t - lastTick < 0.12) return;
      lastTick = t;
      click(0.008, 3200, 4800, 0.03);
    },
    enter() {
      if (!active || closed) return;
      const t = ctx.currentTime;
      // Waking up: a rising four-note glass bloom as the air opens.
      glass(440, t, 0.011, 1.9, -0.25);
      glass(523.25, t + 0.14, 0.0095, 1.8, 0.2);
      glass(659.25, t + 0.28, 0.008, 1.7, -0.15);
      glass(987.77, t + 0.46, 0.006, 1.6, 0.35);
      airGain.gain.cancelScheduledValues(t);
      airGain.gain.setTargetAtTime(0.03, t, 0.14);
      airGain.gain.setTargetAtTime(0.0065, t + 0.8, 0.6);
      reverbGain.gain.cancelScheduledValues(t);
      reverbGain.gain.setTargetAtTime(0.62, t, 0.18);
      reverbGain.gain.setTargetAtTime(0.5, t + 0.9, 0.7);
      padFilter.frequency.cancelScheduledValues(t);
      padFilter.frequency.setTargetAtTime(1800, t, 0.3);
      padFilter.frequency.setTargetAtTime(1400, t + 1.2, 0.9);
    },
    open() {
      if (!active || closed) return;
      const t = ctx.currentTime;
      // Crossing through: a riser sucks the air inward for half a second, then
      // one pitched impact lands as the cell fills the frame. The impact is a
      // transient, not a tone — it falls 150 Hz → 38 Hz and is gone within a
      // second, with a midrange body layer so small speakers still punch.
      const riser = ctx.createBufferSource();
      riser.buffer = warpBuffer;
      const riserBand = ctx.createBiquadFilter();
      riserBand.type = "bandpass";
      riserBand.Q.value = 1.1;
      riserBand.frequency.setValueAtTime(380, t);
      riserBand.frequency.exponentialRampToValueAtTime(3400, t + 0.42);
      const riserGain = ctx.createGain();
      riserGain.gain.setValueAtTime(0.0001, t);
      riserGain.gain.exponentialRampToValueAtTime(0.03, t + 0.38);
      riserGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      riser.connect(riserBand);
      if (typeof ctx.createStereoPanner === "function") {
        const riserPan = ctx.createStereoPanner();
        riserPan.pan.setValueAtTime(-0.5, t);
        riserPan.pan.linearRampToValueAtTime(0.5, t + 0.45);
        riserBand.connect(riserPan);
        riserPan.connect(riserGain);
      } else {
        riserBand.connect(riserGain);
      }
      riserGain.connect(master);
      const riserWet = ctx.createGain();
      riserWet.gain.value = 0.6;
      riserGain.connect(riserWet);
      riserWet.connect(reverbSend);
      riser.start(t, Math.random() * 0.4, 0.55);
      riser.stop(t + 0.6);

      const at = t + 0.42;
      const boom = ctx.createOscillator();
      boom.type = "sine";
      boom.frequency.setValueAtTime(150, at);
      boom.frequency.exponentialRampToValueAtTime(38, at + 0.7);
      const boomGain = ctx.createGain();
      boomGain.gain.setValueAtTime(0.0001, at);
      boomGain.gain.linearRampToValueAtTime(0.12, at + 0.008);
      boomGain.gain.exponentialRampToValueAtTime(0.0001, at + 1.0);
      boom.connect(boomGain);
      boomGain.connect(master);
      const boomWet = ctx.createGain();
      boomWet.gain.value = 0.22;
      boomGain.connect(boomWet);
      boomWet.connect(reverbSend);
      boom.start(at);
      boom.stop(at + 1.05);

      const body = ctx.createOscillator();
      body.type = "triangle";
      body.frequency.setValueAtTime(180, at);
      body.frequency.exponentialRampToValueAtTime(45, at + 0.5);
      const bodyGain = ctx.createGain();
      bodyGain.gain.setValueAtTime(0.0001, at);
      bodyGain.gain.linearRampToValueAtTime(0.045, at + 0.006);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.55);
      body.connect(bodyGain);
      bodyGain.connect(master);
      body.start(at);
      body.stop(at + 0.6);

      // An air snap on top so the hit reads even where the low end cannot.
      const crack = ctx.createBufferSource();
      crack.buffer = noiseBuffer;
      const crackHigh = ctx.createBiquadFilter();
      crackHigh.type = "highpass";
      crackHigh.frequency.value = 1800;
      const crackGain = ctx.createGain();
      crackGain.gain.setValueAtTime(0, at);
      crackGain.gain.linearRampToValueAtTime(0.03, at + 0.003);
      crackGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
      crack.connect(crackHigh);
      crackHigh.connect(crackGain);
      crackGain.connect(master);
      crack.start(at, Math.random() * 0.4, 0.08);
      crack.stop(at + 0.09);

      // A wide final whoosh under the panel opening.
      const whoosh = ctx.createBufferSource();
      whoosh.buffer = warpBuffer;
      const whooshBand = ctx.createBiquadFilter();
      whooshBand.type = "bandpass";
      whooshBand.Q.value = 1;
      whooshBand.frequency.setValueAtTime(900, at);
      whooshBand.frequency.exponentialRampToValueAtTime(420, at + 0.8);
      const whooshGain = ctx.createGain();
      whooshGain.gain.setValueAtTime(0.0001, at);
      whooshGain.gain.exponentialRampToValueAtTime(0.022, at + 0.05);
      whooshGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.85);
      whoosh.connect(whooshBand);
      if (typeof ctx.createStereoPanner === "function") {
        const whooshPan = ctx.createStereoPanner();
        whooshPan.pan.setValueAtTime(-0.6, at);
        whooshPan.pan.linearRampToValueAtTime(0.6, at + 0.8);
        whooshBand.connect(whooshPan);
        whooshPan.connect(whooshGain);
      } else {
        whooshBand.connect(whooshGain);
      }
      whooshGain.connect(master);
      const whooshWet = ctx.createGain();
      whooshWet.gain.value = 0.7;
      whooshGain.connect(whooshWet);
      whooshWet.connect(reverbSend);
      whoosh.start(at, Math.random() * 0.4, 0.95);
      whoosh.stop(at + 1.0);

      // Bloom riding the impact, ringing through the panel opening.
      glass(659.25, at + 0.02, 0.018, 1.6, -0.3);
      glass(987.77, at + 0.1, 0.015, 1.5, 0.25);
      glass(1318.51, at + 0.18, 0.01, 1.4, -0.1);

      shimmerGain.gain.cancelScheduledValues(at);
      shimmerGain.gain.setTargetAtTime(0.011, at, 0.2);
      shimmerGain.gain.setTargetAtTime(0.0045, at + 0.9, 0.7);
      reverbGain.gain.cancelScheduledValues(at);
      reverbGain.gain.setTargetAtTime(0.85, at, 0.1);
      reverbGain.gain.setTargetAtTime(0.5, at + 1.2, 0.6);
    },
    boost(on) {
      if (!active || closed) return;
      const t = ctx.currentTime;
      // Leaning in opens the pad a touch and starts the glass tick.
      padFilter.frequency.setTargetAtTime(on ? 2000 : 1400, t, 0.3);
      if (on) ticksOn();
      else ticksOff();
    },
    dispose() {
      if (closed) return;
      closed = true;
      ticksOff();
      window.clearTimeout(pulseTimer);
      window.clearTimeout(pingTimer);
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setTargetAtTime(0, t, 0.1);
      window.setTimeout(() => {
        void ctx.close().catch(() => {});
      }, 400);
      try {
        for (const voice of voices) voice.stop();
        air.stop();
      } catch {
        /* already stopped */
      }
    },
  };
}

export function PassageGallery({
  items,
  colors = ["#22c7e8", "#0f5f73"],
  backgroundColor = "#080A0C",
  lanes = 5,
  gap = 0.14,
  photoFill = 0.46,
  floorFill = 0.24,
  lineOpacity = 0.1,
  fog = 1,
  speed = 0.55,
  boost = 5,
  look = 1,
  fov = 72,
  hover = true,
  paused = false,
  closeLabel = "Close",
  soundEnableLabel = "Turn sound on",
  soundDisableLabel = "Turn sound off",
  soundHint = "Click anywhere for sound",
  className,
  style,
}: PassageGalleryProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const itemsRef = useRef(items);
  const imagesRef = useRef(new Map<string, HTMLImageElement>());
  const scaledRef = useRef(new Map<string, HTMLCanvasElement>());
  const redrawRef = useRef<() => void>(() => {});
  const hoveredRef = useRef<Hovered | null>(null);
  const hoveredKeyRef = useRef(-1);
  const audioRef = useRef<SoundRig | null>(null);
  const prevOverflowRef = useRef("");
  const diveCloseRef = useRef<() => void>(() => {});
  const [soundOn, setSoundOn] = useState(true);
  const [soundStarted, setSoundStarted] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [focus, setFocus] = useState<{
    item: PassageGalleryItem;
    index: number;
    count: number;
    from: ScreenRect;
    to: ScreenRect;
  } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  // openFocus locks page scroll; if this view unmounts while the lightbox is
  // open (navigation), make sure the page cannot be left unscrollable.
  useEffect(
    () => () => {
      document.documentElement.style.overflow = prevOverflowRef.current;
    },
    [],
  );

  // Sound is part of the corridor and on by default, but it respects the
  // browser's autoplay policy: the rig is only built after the visitor's first
  // real gesture (or at once when they arrive with activation already given),
  // so nothing is ever blocked or played behind their back. The toggle mutes,
  // and the rig still goes quiet whenever the tunnel leaves the viewport or
  // the tab is hidden. The two-note swell fires the first time the corridor is
  // actually on screen, so the sound enters with the animation, not the click.
  useEffect(() => {
    if (!soundOn) return;
    let rig: SoundRig | null = null;
    let announced = false;
    let inView = false;
    let disposed = false;
    const root = rootRef.current;

    const applyActive = () => {
      if (!rig) return;
      const active = inView && !document.hidden;
      rig.setActive(active);
      if (active && !announced) {
        announced = true;
        rig.enter();
      }
    };

    const io = new IntersectionObserver((entries) => {
      inView = entries[0]?.isIntersecting ?? false;
      applyActive();
    });
    if (root) io.observe(root);

    const onVisibility = () => applyActive();
    document.addEventListener("visibilitychange", onVisibility);

    const start = () => {
      if (disposed || rig) return;
      rig = createSoundRig();
      if (!rig) {
        setSoundOn(false);
        return;
      }
      audioRef.current = rig;
      setSoundStarted(true);
      applyActive();
    };

    const userActivation = (
      navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }
    ).userActivation;
    const onGesture = (event: Event) => {
      if ((event.target as Element | null)?.closest?.("[data-sound-toggle]")) return;
      window.removeEventListener("pointerdown", onGesture, true);
      window.removeEventListener("keydown", onGesture, true);
      start();
    };
    if (userActivation?.hasBeenActive) {
      start();
    } else {
      window.addEventListener("pointerdown", onGesture, true);
      window.addEventListener("keydown", onGesture, true);
    }

    return () => {
      disposed = true;
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointerdown", onGesture, true);
      window.removeEventListener("keydown", onGesture, true);
      rig?.dispose();
      if (rig && audioRef.current === rig) audioRef.current = null;
    };
  }, [soundOn]);

  // The rAF loop and the focus overlay read the latest items through this ref;
  // syncing in an effect keeps the ref write outside of render.
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // Warm every capture once and keep a downscaled copy for the frame loop.
  // The captures are multi-megapixel; resampling them into 20–500px cells on
  // every frame is the most expensive work on this canvas. A ≤640px tile copy
  // moves that cost to load time and leaves the per-frame samples cheap.
  useEffect(() => {
    const TEXTURE_MAX = 640;
    for (const { src } of items) {
      let img = imagesRef.current.get(src);
      if (!img) {
        img = new Image();
        img.decoding = "async";
        img.src = src;
        imagesRef.current.set(src, img);
      }
      const prepare = () => {
        if (scaledRef.current.has(src)) return;
        const iw = img!.naturalWidth;
        const ih = img!.naturalHeight;
        if (!iw || !ih) return;
        const scale = Math.min(1, TEXTURE_MAX / Math.max(iw, ih));
        const tile = document.createElement("canvas");
        tile.width = Math.max(1, Math.round(iw * scale));
        tile.height = Math.max(1, Math.round(ih * scale));
        const tctx = tile.getContext("2d");
        if (!tctx) return;
        tctx.imageSmoothingQuality = "high";
        tctx.drawImage(img!, 0, 0, tile.width, tile.height);
        scaledRef.current.set(src, tile);
        redrawRef.current();
      };
      if (img.complete && img.naturalWidth > 0) prepare();
      else img.addEventListener("load", prepare, { once: true });
    }
  }, [items]);

  const openFocus = useCallback(
    (target: Omit<Hovered, "key">, fromLocal?: ScreenRect) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      // Lock page scroll before measuring: hiding the scrollbar shifts the
      // layout a few pixels, and the handover rect must match the canvas
      // box after that shift, not before it.
      const html = document.documentElement;
      prevOverflowRef.current = html.style.overflow;
      html.style.overflow = "hidden";
      const host = canvas.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      let width = Math.min(vw * 0.92, 1180);
      let height = width / 1.6;
      const maxHeight = vh * 0.7;
      if (height > maxHeight) {
        height = maxHeight;
        width = height * 1.6;
      }

      const source = fromLocal ?? target.rect;
      setFocus({
        item: target.item,
        index: target.index,
        count: itemsRef.current.length,
        from: {
          left: host.left + source.left,
          top: host.top + source.top,
          width: source.width,
          height: source.height,
        },
        to: {
          left: (vw - width) / 2,
          top: (vh - height) / 2 - 6,
          width,
          height,
        },
      });
    },
    [],
  );

  const paletteKey = colors.join("|");

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!root || !canvas || !ctx) return;

    ctx.imageSmoothingEnabled = true;
    // Source tiles are already downscaled with high-quality sampling; the
    // frame loop only needs cheap bilinear filtering, which keeps scrolling
    // smooth while the corridor animates.
    ctx.imageSmoothingQuality = "medium";

    const size = { w: 0, h: 0, dpr: 1 };
    const halfW = lanes / 2;
    const wallRows = 4;
    // Cross-section chosen so a wall cell is almost exactly 16:10 — the aspect
    // every product capture already uses. The captures fill their tile with a
    // negligible crop instead of being squashed.
    const halfH = 1.15;
    const cellY = (halfH * 2) / wallRows;
    const pad = gap / 2;
    // Wall cells are 1 unit deep and ~0.63 tall, so the captures are cover-
    // cropped to the cell's own aspect instead of being squashed into it.
    const photoAspect = (1 - gap) / (cellY - pad * 0.7);
    const near = 0.32;
    // Only as deep as the fog lets you see: past ~13 cells the rings are dim
    // enough that drawing (and texturing) them is wasted GPU time.
    const rings = 13;
    const edgeColor = colors[0];
    const glowRgb = hexToRgb(colors[0]);
    const glowColor = `rgba(${glowRgb[0]}, ${glowRgb[1]}, ${glowRgb[2]},`;
    // The centre glow never changes shape, only its position with the lean and
    // the dive; rasterising the gradient into a sprite once keeps a full-frame
    // shader fill out of every frame.
    let glowSprite: HTMLCanvasElement | null = null;
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    let raf = 0;
    let last = performance.now();
    let travel = 3.2;
    let lookX = 0;
    let lookY = 0;
    let visible = true;
    let lastCursor = "";

    const pointer = {
      inside: false,
      x: 0,
      y: 0,
      holding: false,
      downX: 0,
      downY: 0,
      downAt: 0,
    };

    const staticFrame = () => paused || reduceQuery.matches;

    // Click-to-enter: the camera aims at the clicked cell and dollies into it,
    // then the lightbox takes over from that final frame. All plain numbers —
    // the dive never re-renders React until it is time to open the overlay.
    const lastView = { cx: 0, cy: 0, focal: 1 };
    const dive = {
      phase: "idle" as "idle" | "in" | "hold" | "out",
      start: 0,
      target: null as Hovered | null,
      key: -1,
      sx: 0,
      sy: 0,
      rx: 0,
      ry: 0,
      fill: 6,
      quad: null as Quad | null,
      fade: 1,
      aspect: photoAspect,
      src: null as string | null,
    };

    const getImage = (src: string) => {
      let img = imagesRef.current.get(src);
      if (!img) {
        img = new Image();
        img.decoding = "async";
        img.src = src;
        imagesRef.current.set(src, img);
      }
      return img;
    };

    // Photos are dealt from one continuous walk through the item list: every
    // ring picks up where the previous ring left off, so a capture only comes
    // back around after the whole list has been dealt — never in the ring
    // beside it. Deterministic and forward-only with travel, so a tile keeps
    // its image as it scrolls past.
    const walk = { through: 0, ordinal: 0 };
    const ringPhotoCount = (ring: number) => {
      let n = 0;
      for (let j = 0; j < lanes; j++) {
        for (let s = 0; s < 2; s++) if (hash(ring, j, s, 101) < floorFill) n++;
      }
      for (let side = 0; side < 2; side++) {
        for (let row = 0; row < wallRows; row++) {
          if (hash(ring, row, side, 11) < photoFill) n++;
        }
      }
      return n;
    };

    /** Prefer the downscaled tile; fall back to the full image until it exists. */
    const getDrawable = (
      src: string,
    ): { el: CanvasImageSource; w: number; h: number } | null => {
      const tile = scaledRef.current.get(src);
      if (tile) return { el: tile, w: tile.width, h: tile.height };
      const img = getImage(src);
      if (img.complete && img.naturalWidth > 0) {
        return { el: img, w: img.naturalWidth, h: img.naturalHeight };
      }
      return null;
    };

    /**
     * Full-resolution source for the dive cell only. The downscaled tile is
     * fine across the tunnel, but at 6-26x zoom it would be visibly soft — and
     * the sharp DOM image would then pop in at the handover. One cell at full
     * resolution per frame costs little.
     */
    const getFull = (src: string): { el: CanvasImageSource; w: number; h: number } | null => {
      const img = getImage(src);
      if (img.complete && img.naturalWidth > 0) {
        return { el: img, w: img.naturalWidth, h: img.naturalHeight };
      }
      return getDrawable(src);
    };

    const startDive = (target: Hovered) => {
      if (staticFrame()) {
        audioRef.current?.open();
        openFocus(target);
        return;
      }
      if (dive.phase !== "idle") return;
      const { rect } = target;
      dive.target = target;
      dive.key = target.key;
      dive.sx = rect.left + rect.width / 2;
      dive.sy = rect.top + rect.height / 2;
      dive.rx = (dive.sx - lastView.cx) / lastView.focal;
      dive.ry = (dive.sy - lastView.cy) / lastView.focal;
      // Land with the cell covering the panel on both axes — whatever its
      // projected shape — so the visible frame is photo edge to edge when the
      // lightbox takes over.
      dive.fill = Math.min(
        26,
        Math.max(
          2,
          (size.w * 1.28) / Math.max(rect.width, 1),
          (size.h * 1.28) / Math.max(rect.height, 1),
        ),
      );
      dive.quad = null;
      dive.start = performance.now();
      dive.phase = "in";
      audioRef.current?.open();
    };

    const pathQuad = (quad: Quad) => {
      ctx.beginPath();
      ctx.moveTo(quad[0][0], quad[0][1]);
      ctx.lineTo(quad[1][0], quad[1][1]);
      ctx.lineTo(quad[2][0], quad[2][1]);
      ctx.lineTo(quad[3][0], quad[3][1]);
      ctx.closePath();
    };

    const outlineTile = (quad: Quad, alpha: number) => {
      if (alpha < 0.004) return;
      pathQuad(quad);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    /**
     * Draw one textured triangle. The screen triangle is clipped, then an
     * affine transform maps texture space (0..1 on both axes) onto it — the
     * standard 2D-canvas stand-in for WebGL texture mapping. Two of these per
     * quad are enough at tile sizes.
     */
    const textureTriangle = (
      p0: Point,
      p1: Point,
      p2: Point,
      uv0: Point,
      uv1: Point,
      uv2: Point,
      img: CanvasImageSource,
      sx: number,
      sy: number,
      sw: number,
      sh: number,
    ) => {
      const det =
        (uv1[0] - uv0[0]) * (uv2[1] - uv0[1]) -
        (uv2[0] - uv0[0]) * (uv1[1] - uv0[1]);
      if (Math.abs(det) < 1e-8) return;

      const a = ((p1[0] - p0[0]) * (uv2[1] - uv0[1]) - (p2[0] - p0[0]) * (uv1[1] - uv0[1])) / det;
      const b = ((p1[1] - p0[1]) * (uv2[1] - uv0[1]) - (p2[1] - p0[1]) * (uv1[1] - uv0[1])) / det;
      const c = ((p2[0] - p0[0]) * (uv1[0] - uv0[0]) - (p1[0] - p0[0]) * (uv2[0] - uv0[0])) / det;
      const d = ((p2[1] - p0[1]) * (uv1[0] - uv0[0]) - (p1[1] - p0[1]) * (uv2[0] - uv0[0])) / det;
      const e = p0[0] - a * uv0[0] - c * uv0[1];
      const f = p0[1] - b * uv0[0] - d * uv0[1];

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.closePath();
      ctx.clip();
      ctx.transform(a, b, c, d, e, f);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 1, 1);
      ctx.restore();
    };

    /** Centre crop of the capture cut to `aspect` — the window a cell samples. */
    const cropWindow = (
      imgAspect: number,
      aspect: number,
    ): [number, number, number, number] => {
      const tol = 0.03;
      let u0 = 0;
      let v0 = 0;
      let u1 = 1;
      let v1 = 1;
      if (imgAspect > aspect * (1 + tol)) {
        const f = aspect / imgAspect;
        u0 = (1 - f) / 2;
        u1 = 1 - u0;
      } else if (imgAspect < aspect / (1 + tol)) {
        const f = imgAspect / aspect;
        v0 = (1 - f) / 2;
        v1 = 1 - v0;
      }
      return [u0, v0, u1, v1];
    };

    const drawPhoto = (
      quad: Quad,
      tex: { el: CanvasImageSource; w: number; h: number } | null,
      fade: number,
      hot: boolean,
      aspect = photoAspect,
      uvCrop?: [number, number, number, number],
    ) => {
      pathQuad(quad);
      ctx.globalAlpha = fade * 0.9;
      ctx.fillStyle = "#0d1115";
      ctx.fill();

      // Far tiles are a handful of pixels on screen; sampling the capture into
      // them costs a clip + two affine draws per cell and shows nothing. The
      // flat surface plus the hairline is indistinguishable at that size.
      let minX = quad[0][0];
      let maxX = minX;
      let minY = quad[0][1];
      let maxY = minY;
      for (let i = 1; i < 4; i++) {
        if (quad[i][0] < minX) minX = quad[i][0];
        if (quad[i][0] > maxX) maxX = quad[i][0];
        if (quad[i][1] < minY) minY = quad[i][1];
        if (quad[i][1] > maxY) maxY = quad[i][1];
      }
      const onScreenPixels = (maxX - minX) * (maxY - minY);

      if (tex && (hot || onScreenPixels >= 260)) {
        // Fill the cell at the cell's own ratio, never by stretching. The
        // sampled UV window is the centre of the capture cut to the cell's
        // proportions — the same result as re-capturing the screen in a window
        // of that ratio — so walls, floor and ceiling are covered edge to edge
        // with no empty bands and no squashed UI. Floor and ceiling cells are
        // square in world space and simply get a square centre cut.
        const iw = tex.w;
        const ih = tex.h;
        const [u0, v0, u1, v1] = uvCrop ?? cropWindow(iw / ih, aspect);

        ctx.globalAlpha = fade;
        ctx.save();
        pathQuad(quad);
        ctx.clip();
        textureTriangle(
          quad[0],
          quad[1],
          quad[2],
          [u0, v0],
          [u1, v0],
          [u1, v1],
          tex.el,
          0,
          0,
          iw,
          ih,
        );
        textureTriangle(
          quad[0],
          quad[2],
          quad[3],
          [u0, v0],
          [u1, v1],
          [u0, v1],
          tex.el,
          0,
          0,
          iw,
          ih,
        );
        ctx.restore();
      }

      if (hot) {
        pathQuad(quad);
        ctx.globalAlpha = fade * 0.12;
        ctx.fillStyle = "#ffffff";
        ctx.fill();
      }

      pathQuad(quad);
      ctx.globalAlpha = fade * (hot ? 0.9 : 0.26);
      ctx.strokeStyle = hot ? edgeColor : "#ffffff";
      ctx.lineWidth = hot ? 1.5 : 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    const draw = () => {
      const { w, h, dpr } = size;
      if (!w || !h) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, w, h);

      const now = performance.now();
      let diveP = 0;
      if (dive.phase === "in") {
        diveP = Math.min(1, (now - dive.start) / 560);
      } else if (dive.phase === "hold") {
        diveP = 1;
      } else if (dive.phase === "out") {
        const back = Math.min(1, (now - dive.start) / 460);
        diveP = 1 - back;
        if (back >= 1) dive.phase = "idle";
      }
      const diving = dive.phase !== "idle" || diveP > 0;

      const focal0 = (h * 0.5) / Math.tan((fov * Math.PI) / 360);
      const lean = reduced || paused || diving ? 0 : look;
      let cx = w / 2 + lookX * w * 0.05 * lean;
      let cy = h / 2 + lookY * h * 0.042 * lean;
      let focal = focal0;
      lastView.cx = cx;
      lastView.cy = cy;
      lastView.focal = focal0;

      if (diving && diveP > 0) {
        // The clicked cell glides to the centre of the frame while the lens
        // pushes in toward it. Moving the projection centre is the 2D
        // equivalent of turning the camera to that corner of the tunnel.
        const e = diveP * diveP * (3 - 2 * diveP);
        focal = focal0 * (1 + (dive.fill - 1) * e);
        cx = dive.sx + (w / 2 - dive.sx) * e - focal * dive.rx;
        cy = dive.sy + (h / 2 - dive.sy) * e - focal * dive.ry;
      }

      if (!glowSprite || glowSprite.width !== w || glowSprite.height !== h) {
        const sprite = document.createElement("canvas");
        sprite.width = Math.max(1, w);
        sprite.height = Math.max(1, h);
        const sctx = sprite.getContext("2d");
        if (sctx) {
          const glow = sctx.createRadialGradient(
            w / 2,
            h / 2,
            0,
            w / 2,
            h / 2,
            Math.max(w, h) * 0.55,
          );
          glow.addColorStop(0, `${glowColor}0.07)`);
          glow.addColorStop(0.45, `${glowColor}0.02)`);
          glow.addColorStop(1, `${glowColor}0)`);
          sctx.fillStyle = glow;
          sctx.fillRect(0, 0, w, h);
        }
        glowSprite = sprite;
      }
      ctx.drawImage(glowSprite, Math.round(cx - w / 2), Math.round(cy - h / 2));

      const project = (x: number, y: number, z: number): Point => [
        cx + (focal * x) / z,
        cy + (focal * y) / z,
      ];

      const frac = travel - Math.floor(travel);
      const baseRing = Math.floor(travel);
      const currentItems = itemsRef.current;
      const itemCount = currentItems.length;
      // One stride for every ring keeps the deal continuous; a coprime step
      // means no ring ever shows the same capture twice.
      const stride = chooseStride(itemCount, 0.6180339887);
      let hovered: Hovered | null = null;

      // Ordinal at the start of each visible ring, carried from the walk.
      const ordinals: number[] = [];
      if (itemCount > 0) {
        while (walk.through < baseRing + 1) {
          walk.ordinal = (walk.ordinal + ringPhotoCount(walk.through)) % itemCount;
          walk.through++;
        }
        let acc = walk.ordinal;
        for (let k = 1; k <= rings; k++) {
          ordinals[k] = acc;
          acc = (acc + ringPhotoCount(baseRing + k)) % itemCount;
        }
      }

      for (let k = rings; k >= 1; k--) {
        const zNear = k - frac;
        if (zNear < near) continue;
        const zFar = zNear + 1 - pad;
        const zNearPad = zNear + pad;
        const fade = Math.exp(-(zNear + 0.4) * 0.16 * fog);
        const ring = baseRing + k;

        const startIndex = itemCount > 0 ? (ordinals[k] * stride) % itemCount : 0;
        let photoOrdinal = 0;

        for (let j = 0; j < lanes; j++) {
          const x0 = -halfW + j + pad;
          const x1 = -halfW + j + 1 - pad;
          for (let s = 0; s < 2; s++) {
            const y = s === 0 ? halfH : -halfH;
            const quad: Quad = [
              project(x0, y, zNearPad),
              project(x1, y, zNearPad),
              project(x1, y, zFar),
              project(x0, y, zFar),
            ];
            // No solid accent tiles anywhere: empty cells are just the hairline
            // grid, and both floor and ceiling carry the same captures as the
            // walls. Keys live in a separate range (ring * 100 + 20..29) so
            // they can never collide with a wall cell of the same ring.
            const key = ring * 100 + 20 + j * 2 + s;
            const roll = hash(ring, j, s, 101);
            if (currentItems.length > 0 && roll < floorFill) {
              const index = (startIndex + photoOrdinal * stride) % itemCount;
              photoOrdinal++;
              const item = currentItems[index];
              const isDiveCell = diving && key === dive.key;
              drawPhoto(
                quad,
                isDiveCell ? getFull(item.src) : getDrawable(item.src),
                fade,
                hoveredKeyRef.current === key,
                1,
              );
              if (isDiveCell) {
                dive.quad = quad;
                dive.fade = fade;
                dive.aspect = 1;
                dive.src = item.src;
              }
              if (
                hover &&
                !diving &&
                pointer.inside &&
                pointInQuad(pointer.x, pointer.y, quad)
              ) {
                hovered = { key, item, index, rect: quadRect(quad) };
              }
            } else {
              outlineTile(quad, fade * lineOpacity);
            }
          }
        }

        for (let side = 0; side < 2; side++) {
          const wallX = side === 0 ? -halfW : halfW;
          for (let row = 0; row < wallRows; row++) {
            const y0 = -halfH + row * cellY + pad * 0.35;
            const y1 = -halfH + (row + 1) * cellY - pad * 0.35;
            const key = ring * 100 + row * 2 + side;

            // Corners are ordered for texture use: top-left, top-right,
            // bottom-right, bottom-left as seen face-on. The left wall's
            // natural left edge is the near edge; the right wall's is the far
            // edge (you would be facing -x / +x respectively). Getting this
            // backwards mirrors every capture.
            const quad: Quad =
              side === 0
                ? [
                    project(wallX, y0, zNearPad),
                    project(wallX, y0, zFar),
                    project(wallX, y1, zFar),
                    project(wallX, y1, zNearPad),
                  ]
                : [
                    project(wallX, y0, zFar),
                    project(wallX, y0, zNearPad),
                    project(wallX, y1, zNearPad),
                    project(wallX, y1, zFar),
                  ];

            const roll = hash(ring, row, side, 11);
            if (currentItems.length > 0 && roll < photoFill) {
              const index = (startIndex + photoOrdinal * stride) % itemCount;
              photoOrdinal++;
              const item = currentItems[index];
              const isDiveCell = diving && key === dive.key;
              drawPhoto(
                quad,
                isDiveCell ? getFull(item.src) : getDrawable(item.src),
                fade,
                hoveredKeyRef.current === key,
              );
              if (isDiveCell) {
                dive.quad = quad;
                dive.fade = fade;
                dive.aspect = photoAspect;
                dive.src = item.src;
              }
              if (
                hover &&
                !diving &&
                pointer.inside &&
                pointInQuad(pointer.x, pointer.y, quad)
              ) {
                hovered = { key, item, index, rect: quadRect(quad) };
              }
            } else {
              outlineTile(quad, fade * lineOpacity);
            }
          }
        }
      }

      if (diving && dive.quad && dive.src) {
        // Lift the entered cell above the tunnel while the camera rushes in,
        // so a nearer ring can never swallow the photo being flown into. The
        // hover accent stays on it so the edge does not flicker off at click.
        const tex = getFull(dive.src);
        let quad: Quad = dive.quad;
        let uv: [number, number, number, number] | undefined;
        let alpha = Math.min(1, dive.fade * 1.4);
        // A cell seen at an angle never fills the panel by itself — its far
        // edge stays short of the frame, so a straight handover would flash
        // background bands and then pop when the DOM panel paints. Over the
        // back half of the flight, bend the quad onto the panel rect and
        // relax the crop to the panel's cover window: the frozen frame and
        // the lightbox then share one framing, pixel for pixel.
        const settle = Math.min(1, Math.max(0, (diveP - 0.55) / 0.45));
        const bend = settle * settle * (3 - 2 * settle);
        if (bend > 0 && tex) {
          const frame: Quad = [
            [0, 0],
            [w, 0],
            [w, h],
            [0, h],
          ];
          quad = dive.quad.map((point, i) => [
            point[0] + (frame[i][0] - point[0]) * bend,
            point[1] + (frame[i][1] - point[1]) * bend,
          ]) as Quad;
          const imgAspect = tex.w / tex.h;
          const cell = cropWindow(imgAspect, dive.aspect);
          const panel = cropWindow(imgAspect, w / h);
          uv = [
            cell[0] + (panel[0] - cell[0]) * bend,
            cell[1] + (panel[1] - cell[1]) * bend,
            cell[2] + (panel[2] - cell[2]) * bend,
            cell[3] + (panel[3] - cell[3]) * bend,
          ];
          alpha = Math.max(alpha, bend);
        }
        drawPhoto(quad, tex, alpha, true, dive.aspect, uv);
      }

      if (hovered && hovered.key !== hoveredKeyRef.current) {
        audioRef.current?.hoverTick();
      }

      hoveredKeyRef.current = hovered ? hovered.key : -1;
      hoveredRef.current = hovered
        ? { key: hovered.key, item: hovered.item, index: hovered.index, rect: hovered.rect }
        : null;

      const cursor = hovered ? "pointer" : "";
      if (cursor !== lastCursor) {
        canvas.style.cursor = cursor;
        lastCursor = cursor;
      }

      if (dive.phase === "in" && diveP >= 1 && dive.target) {
        // Hand over to the lightbox from the full panel frame: by now the
        // bent cell covers the canvas completely. The rect is canvas-local;
        // openFocus offsets it by the canvas position, so the overlay starts
        // on exactly the frozen frame and there is no framing jump. Measure
        // the live CSS box: the scroll lock removes the scrollbar, and the
        // panel must start on the canvas as it is displayed now, not at the
        // backing-store size from before that shift.
        openFocus(dive.target, {
          left: 0,
          top: 0,
          width: canvas.clientWidth,
          height: canvas.clientHeight,
        });
        dive.phase = "hold";
        dive.target = null;
      }
    };

    const resize = () => {
      // clientWidth/Height are layout sizes, so a scale/translate on an
      // ancestor during an entrance animation cannot leave the backing store
      // (and the handover rect) sized to a transformed value.
      size.w = Math.max(1, canvas.clientWidth);
      size.h = Math.max(1, canvas.clientHeight);
      size.dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.round(size.w * size.dpr);
      canvas.height = Math.round(size.h * size.dpr);
      draw();
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const still = staticFrame();
      const cruising = !still && dive.phase === "idle";

      if (cruising) {
        travel += dt * speed * (pointer.holding ? boost : 1);
      }

      if (cruising) {
        const targetX = pointer.inside ? (pointer.x / size.w - 0.5) * 2 : 0;
        const targetY = pointer.inside ? (pointer.y / size.h - 0.5) * 2 : 0;
        lookX += (targetX - lookX) * Math.min(1, dt * 6);
        lookY += (targetY - lookY) * Math.min(1, dt * 6);
      } else if (still) {
        lookX = 0;
        lookY = 0;
      }

      draw();
      if (dive.phase === "hold") {
        // The lightbox is open over a frozen, fully-zoomed frame; idle until
        // it closes, then the close hook restarts the loop for the ride out.
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (raf || staticFrame()) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    redrawRef.current = () => {
      if (staticFrame()) draw();
    };

    diveCloseRef.current = () => {
      if (dive.phase === "idle") return;
      if (staticFrame()) {
        dive.phase = "idle";
        draw();
        return;
      }
      dive.phase = "out";
      dive.start = performance.now();
      start();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(root);

    const io = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? false;
      if (visible) start();
      else stop();
    });
    io.observe(root);

    const onVisibility = () => {
      if (document.hidden) stop();
      else if (visible) start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const localPoint = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    };

    const onPointerMove = (event: PointerEvent) => {
      localPoint(event);
      pointer.inside = true;
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      localPoint(event);
      pointer.inside = true;
      pointer.holding = true;
      pointer.downX = event.clientX;
      pointer.downY = event.clientY;
      pointer.downAt = performance.now();
      audioRef.current?.boost(true);
      canvas.setPointerCapture(event.pointerId);
    };

    const onPointerUp = (event: PointerEvent) => {
      pointer.holding = false;
      audioRef.current?.boost(false);
      const distance = Math.hypot(
        event.clientX - pointer.downX,
        event.clientY - pointer.downY,
      );
      const elapsed = performance.now() - pointer.downAt;
      if (distance < 8 && elapsed < 450 && hoveredRef.current) {
        startDive(hoveredRef.current);
      }
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    };

    const onPointerCancel = (event: PointerEvent) => {
      pointer.holding = false;
      audioRef.current?.boost(false);
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      pointer.holding = false;
      audioRef.current?.boost(false);
    };

    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerCancel);
    canvas.addEventListener("pointerleave", onPointerLeave);

    resize();
    start();

    return () => {
      stop();
      observer.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerCancel);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.style.cursor = "";
      redrawRef.current = () => {};
      diveCloseRef.current = () => {};
    };
    // The colours tuple changes identity every render while only its contents
    // matter, so the joined key is what decides whether to rebuild.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    backgroundColor,
    lanes,
    gap,
    photoFill,
    floorFill,
    lineOpacity,
    fog,
    speed,
    boost,
    look,
    fov,
    hover,
    paused,
    reduced,
    openFocus,
    paletteKey,
  ]);

  return (
    <div
      ref={rootRef}
      className={cn("relative w-full select-none overflow-hidden", className)}
      style={{ touchAction: "pan-y", ...style }}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block h-full w-full"
        aria-hidden="true"
      />
      <button
        type="button"
        data-sound-toggle=""
        onClick={() => setSoundOn((value) => !value)}
        aria-pressed={soundOn}
        aria-label={soundOn ? soundDisableLabel : soundEnableLabel}
        title={soundOn ? soundDisableLabel : soundEnableLabel}
        className="absolute top-3 right-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#0B0E11]/60 text-white/55 backdrop-blur-sm transition-colors hover:border-white/25 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--x-accent,#22c7e8)] motion-reduce:transition-none"
      >
        <SoundGlyph on={soundOn} />
      </button>
      {soundOn && !soundStarted && (
        <p className="pointer-events-none absolute bottom-3 left-4 z-10 flex items-center gap-2 font-mono text-[0.625rem] tracking-[0.12em] text-white/50 uppercase">
          <span
            aria-hidden="true"
            className="block size-1.5 rounded-full bg-[color:var(--x-accent,#22c7e8)] motion-safe:animate-pulse"
          />
          {soundHint}
        </p>
      )}
      {focus &&
        typeof document !== "undefined" &&
        createPortal(
          <FocusView
            key={`${focus.item.src}-${focus.index}`}
            focus={focus}
            reduced={reduced}
            closeLabel={closeLabel}
            onClose={() => {
              document.documentElement.style.overflow = prevOverflowRef.current;
              setFocus(null);
              diveCloseRef.current();
            }}
          />,
          document.body,
        )}
    </div>
  );
}

function SoundGlyph({ on }: { on: boolean }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 5 6.5 8.5H3.5v7h3L11 19V5Z" />
      {on ? (
        <>
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 6a9 9 0 0 1 0 12" />
        </>
      ) : (
        <path d="M16 9.5 21 14.5M21 9.5 16 14.5" />
      )}
    </svg>
  );
}

function FocusView({
  focus,
  reduced,
  closeLabel,
  onClose,
}: {
  focus: {
    item: PassageGalleryItem;
    index: number;
    count: number;
    from: ScreenRect;
    to: ScreenRect;
  };
  reduced: boolean;
  closeLabel: string;
  onClose: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [closing, setClosing] = useState(false);
  const [ready, setReady] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const { item, index, count, from, to } = focus;

  // The panel starts exactly on the frozen canvas frame. Until the <img> has
  // decoded, the figure stays fully transparent so that frame shows through
  // untouched; once decoded it replaces it in a single paint. No fade — a fade
  // over the dimming backdrop would read as a brightness pulse.
  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;
    let alive = true;
    const done = () => {
      if (alive) setReady(true);
    };
    if (img.complete && img.naturalWidth > 0) {
      if (typeof img.decode === "function") img.decode().then(done, done);
      else done();
    } else {
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
    }
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      if (reduced) {
        setExpanded(true);
        return;
      }
      second = requestAnimationFrame(() => setExpanded(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [ready, reduced]);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  const close = useCallback(() => {
    setClosing(true);
    setExpanded(false);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(onClose, reduced ? 0 : 520);
  }, [onClose, reduced]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timerRef.current);
    };
  }, [close]);

  const chrome = expanded && !closing;
  const rect = chrome ? to : from;
  // The dive already decelerates to rest at the handover, so the panel eases
  // out of rest too — no velocity step at the frame where the canvas freezes.
  const ease = "cubic-bezier(0.42, 0, 0.18, 1)";
  const transition = reduced
    ? "none"
    : `left 520ms ${ease}, top 520ms ${ease}, width 520ms ${ease}, height 520ms ${ease}, border-radius 520ms ${ease}, box-shadow 520ms ${ease}, border-color 520ms ${ease}`;

  return (
    <div
      className="fixed inset-0 z-[100]"
      role="dialog"
      aria-modal="true"
      aria-label={item.title ?? item.alt}
    >
      <div
        className={cn(
          "absolute inset-0 bg-[#05070A]/85 transition-opacity duration-300 motion-reduce:transition-none",
          chrome ? "opacity-100" : "opacity-0",
        )}
        onClick={close}
        aria-hidden="true"
      />

      <figure
        className="absolute m-0 overflow-hidden border"
        style={{
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          borderRadius: chrome ? 12 : 0,
          borderColor: chrome ? "rgba(255, 255, 255, 0.15)" : "rgba(255, 255, 255, 0)",
          backgroundColor: ready ? "#0B0E11" : "transparent",
          boxShadow: chrome ? "0 30px 120px rgba(0, 0, 0, 0.6)" : "0 0 0 rgba(0, 0, 0, 0)",
          transition,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={item.src}
          alt={item.alt}
          draggable={false}
          className="h-full w-full object-cover"
          style={{ opacity: ready ? 1 : 0 }}
        />
      </figure>

      <button
        ref={closeRef}
        type="button"
        onClick={close}
        aria-label={closeLabel}
        className={cn(
          "text-ink-muted hover:text-ink border-line-strong absolute top-5 right-5 z-10 grid size-10 place-items-center rounded-full border bg-black/40 backdrop-blur transition-[color,opacity] duration-300 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none",
          chrome ? "opacity-100" : "opacity-0",
        )}
      >
        <span aria-hidden="true" className="text-lg leading-none">
          ×
        </span>
      </button>

      <div
        className={cn(
          "absolute text-center transition-opacity duration-300 motion-reduce:transition-none",
          chrome ? "opacity-100" : "opacity-0",
        )}
        style={{
          left: to.left,
          width: to.width,
          top: Math.min(to.top + to.height + 14, window.innerHeight - 68),
        }}
      >
        <p className="text-ink text-sm font-medium tracking-[-0.01em]">
          {item.title}
          <span className="text-ink-subtle font-normal">
            {" "}
            · {index + 1} / {count}
          </span>
        </p>
        {item.caption && (
          <p className="text-ink-muted mx-auto mt-1 max-w-xl text-[0.8125rem] leading-relaxed">
            {item.caption}
          </p>
        )}
      </div>
    </div>
  );
}

export default PassageGallery;
