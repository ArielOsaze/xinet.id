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
 *  - Cell placement and photo selection come from a hash of the cell's absolute
 *    ring index, so a tile keeps its image as it travels, and nothing re-renders
 *    React during the sequence.
 *  - Page scrolling is never hijacked. The tunnel cruises on its own; holding
 *    the pointer accelerates it, and a click opens a photo full-screen. On a
 *    landing page, a component that swallows the wheel is a trap, not a feature.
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
 * same capture twice; the ring-seeded start point then keeps repeats from
 * lining up between rings.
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
  className,
  style,
}: PassageGalleryProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const itemsRef = useRef(items);
  const imagesRef = useRef(new Map<string, HTMLImageElement>());
  const redrawRef = useRef<() => void>(() => {});
  const hoveredRef = useRef<Omit<Hovered, "key"> | null>(null);
  const hoveredKeyRef = useRef(-1);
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

  // The rAF loop and the focus overlay read the latest items through this ref;
  // syncing in an effect keeps the ref write outside of render.
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // Warm every capture once; drawImage picks them up from the cache.
  useEffect(() => {
    for (const { src } of items) {
      let img = imagesRef.current.get(src);
      if (!img) {
        img = new Image();
        img.decoding = "async";
        img.src = src;
        imagesRef.current.set(src, img);
      }
      if (!img.complete) {
        img.addEventListener("load", () => redrawRef.current(), {
          once: true,
        });
      }
    }
  }, [items]);

  const openFocus = useCallback((target: Omit<Hovered, "key">) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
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

    setFocus({
      item: target.item,
      index: target.index,
      count: itemsRef.current.length,
      from: {
        left: host.left + target.rect.left,
        top: host.top + target.rect.top,
        width: target.rect.width,
        height: target.rect.height,
      },
      to: {
        left: (vw - width) / 2,
        top: (vh - height) / 2 - 6,
        width,
        height,
      },
    });
  }, []);

  const paletteKey = colors.join("|");

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!root || !canvas || !ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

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
    const rings = 17;
    const edgeColor = colors[0];
    const glowRgb = hexToRgb(colors[0]);
    const glowColor = `rgba(${glowRgb[0]}, ${glowRgb[1]}, ${glowRgb[2]},`;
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

    const pathQuad = (quad: Quad) => {
      ctx.beginPath();
      ctx.moveTo(quad[0][0], quad[0][1]);
      ctx.lineTo(quad[1][0], quad[1][1]);
      ctx.lineTo(quad[2][0], quad[2][1]);
      ctx.lineTo(quad[3][0], quad[3][1]);
      ctx.closePath();
    };

    /** Point at (a, b) ∈ [0,1]² on the quad, interpolated bilinearly. */
    const quadPoint = (quad: Quad, a: number, b: number): Point => {
      const topX = quad[0][0] + (quad[1][0] - quad[0][0]) * a;
      const topY = quad[0][1] + (quad[1][1] - quad[0][1]) * a;
      const botX = quad[3][0] + (quad[2][0] - quad[3][0]) * a;
      const botY = quad[3][1] + (quad[2][1] - quad[3][1]) * a;
      return [topX + (botX - topX) * b, topY + (botY - topY) * b];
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
      img: HTMLImageElement,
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

    const drawPhoto = (
      quad: Quad,
      img: HTMLImageElement,
      fade: number,
      hot: boolean,
      aspect = photoAspect,
    ) => {
      pathQuad(quad);
      ctx.globalAlpha = fade * 0.9;
      ctx.fillStyle = "#0d1115";
      ctx.fill();

      if (img.complete && img.naturalWidth > 0) {
        // Contain, never stretch. The capture is drawn into the largest inner
        // quad whose proportions match its own ratio, so every screenshot keeps
        // its true shape; whatever gap remains stays as the dark cell around
        // it. UV cropping would fill the cell but squash the capture, which is
        // exactly the anomaly this avoids. Floor and ceiling cells are square
        // in world space, so they pass aspect=1 and read as 16:10 screens
        // mounted flat on the surface.
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;
        const imgAspect = iw / ih;
        const tol = 0.02;

        let fit: Quad = quad;
        if (imgAspect > aspect * (1 + tol)) {
          const f = aspect / imgAspect;
          const b0 = (1 - f) / 2;
          fit = [
            quadPoint(quad, 0, b0),
            quadPoint(quad, 1, b0),
            quadPoint(quad, 1, 1 - b0),
            quadPoint(quad, 0, 1 - b0),
          ];
        } else if (imgAspect < aspect / (1 + tol)) {
          const f = imgAspect / aspect;
          const a0 = (1 - f) / 2;
          fit = [
            quadPoint(quad, a0, 0),
            quadPoint(quad, 1 - a0, 0),
            quadPoint(quad, 1 - a0, 1),
            quadPoint(quad, a0, 1),
          ];
        }

        ctx.globalAlpha = fade;
        ctx.save();
        pathQuad(fit);
        ctx.clip();
        textureTriangle(
          fit[0],
          fit[1],
          fit[2],
          [0, 0],
          [1, 0],
          [1, 1],
          img,
          0,
          0,
          iw,
          ih,
        );
        textureTriangle(
          fit[0],
          fit[2],
          fit[3],
          [0, 0],
          [1, 1],
          [0, 1],
          img,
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

      const focal = (h * 0.5) / Math.tan((fov * Math.PI) / 360);
      const lean = reduced || paused ? 0 : look;
      const cx = w / 2 + lookX * w * 0.05 * lean;
      const cy = h / 2 + lookY * h * 0.042 * lean;

      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.55);
      glow.addColorStop(0, `${glowColor}0.07)`);
      glow.addColorStop(0.45, `${glowColor}0.02)`);
      glow.addColorStop(1, `${glowColor}0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      const project = (x: number, y: number, z: number): Point => [
        cx + (focal * x) / z,
        cy + (focal * y) / z,
      ];

      const frac = travel - Math.floor(travel);
      const baseRing = Math.floor(travel);
      const currentItems = itemsRef.current;
      let hovered: Hovered | null = null;

      for (let k = rings; k >= 1; k--) {
        const zNear = k - frac;
        if (zNear < near) continue;
        const zFar = zNear + 1 - pad;
        const zNearPad = zNear + pad;
        const fade = Math.exp(-(zNear + 0.4) * 0.16 * fog);
        const ring = baseRing + k;

        // Every photo cell in one ring gets a different capture before any
        // repeats: a coprime stride walks the whole list, and the ring-seeded
        // start keeps copies from lining up between rings.
        const itemCount = currentItems.length;
        const stride = chooseStride(itemCount, hash(ring, 0, 0, 73));
        const startIndex =
          itemCount > 0
            ? Math.floor(hash(ring, 0, 0, 71) * itemCount) % itemCount
            : 0;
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
              drawPhoto(quad, getImage(item.src), fade, hoveredKeyRef.current === key, 1);
              if (hover && pointer.inside && pointInQuad(pointer.x, pointer.y, quad)) {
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
              drawPhoto(quad, getImage(item.src), fade, hoveredKeyRef.current === key);
              if (hover && pointer.inside && pointInQuad(pointer.x, pointer.y, quad)) {
                hovered = { key, item, index, rect: quadRect(quad) };
              }
            } else {
              outlineTile(quad, fade * lineOpacity);
            }
          }
        }
      }

      hoveredKeyRef.current = hovered ? hovered.key : -1;
      hoveredRef.current = hovered
        ? { item: hovered.item, index: hovered.index, rect: hovered.rect }
        : null;

      const cursor = hovered ? "pointer" : "";
      if (cursor !== lastCursor) {
        canvas.style.cursor = cursor;
        lastCursor = cursor;
      }
    };

    const resize = () => {
      const rect = root.getBoundingClientRect();
      size.w = Math.max(1, Math.round(rect.width));
      size.h = Math.max(1, Math.round(rect.height));
      size.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(size.w * size.dpr);
      canvas.height = Math.round(size.h * size.dpr);
      draw();
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const still = staticFrame();

      if (!still) {
        travel += dt * speed * (pointer.holding ? boost : 1);
      }

      const targetX = pointer.inside ? (pointer.x / size.w - 0.5) * 2 : 0;
      const targetY = pointer.inside ? (pointer.y / size.h - 0.5) * 2 : 0;
      if (!still) {
        lookX += (targetX - lookX) * Math.min(1, dt * 6);
        lookY += (targetY - lookY) * Math.min(1, dt * 6);
      } else {
        lookX = 0;
        lookY = 0;
      }

      draw();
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
      canvas.setPointerCapture(event.pointerId);
    };

    const onPointerUp = (event: PointerEvent) => {
      pointer.holding = false;
      const distance = Math.hypot(
        event.clientX - pointer.downX,
        event.clientY - pointer.downY,
      );
      const elapsed = performance.now() - pointer.downAt;
      if (distance < 8 && elapsed < 450 && hoveredRef.current) {
        openFocus(hoveredRef.current);
      }
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    };

    const onPointerCancel = (event: PointerEvent) => {
      pointer.holding = false;
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      pointer.holding = false;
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
      {focus &&
        typeof document !== "undefined" &&
        createPortal(
          <FocusView
            key={`${focus.item.src}-${focus.index}`}
            focus={focus}
            reduced={reduced}
            closeLabel={closeLabel}
            onClose={() => setFocus(null)}
          />,
          document.body,
        )}
    </div>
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
  const closeRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const { item, index, count, from, to } = focus;

  useEffect(() => {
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
  }, [reduced]);

  useEffect(() => {
    closeRef.current?.focus();
    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = previous;
    };
  }, []);

  const close = useCallback(() => {
    setClosing(true);
    setExpanded(false);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(onClose, reduced ? 0 : 420);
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

  const rect = expanded && !closing ? to : from;
  const transition = reduced
    ? "none"
    : "left 420ms cubic-bezier(0.22, 0.61, 0.36, 1), top 420ms cubic-bezier(0.22, 0.61, 0.36, 1), width 420ms cubic-bezier(0.22, 0.61, 0.36, 1), height 420ms cubic-bezier(0.22, 0.61, 0.36, 1)";

  return (
    <div
      className="fixed inset-0 z-[100]"
      role="dialog"
      aria-modal="true"
      aria-label={item.title ?? item.alt}
    >
      <div
        className={cn(
          "absolute inset-0 bg-[#05070A]/85 backdrop-blur-[3px] transition-opacity duration-300 motion-reduce:transition-none",
          expanded && !closing ? "opacity-100" : "opacity-0",
        )}
        onClick={close}
        aria-hidden="true"
      />

      <figure
        className="absolute m-0 overflow-hidden rounded-xl border border-white/15 bg-[#0B0E11] shadow-[0_30px_120px_rgba(0,0,0,0.6)]"
        style={{
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          transition,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.src}
          alt={item.alt}
          draggable={false}
          className="h-full w-full object-contain"
        />
      </figure>

      <button
        ref={closeRef}
        type="button"
        onClick={close}
        aria-label={closeLabel}
        className="text-ink-muted hover:text-ink border-line-strong absolute top-5 right-5 z-10 grid size-10 place-items-center rounded-full border bg-black/40 backdrop-blur transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
      >
        <span aria-hidden="true" className="text-lg leading-none">
          ×
        </span>
      </button>

      <div
        className={cn(
          "absolute text-center transition-opacity duration-300 motion-reduce:transition-none",
          expanded && !closing ? "opacity-100" : "opacity-0",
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
