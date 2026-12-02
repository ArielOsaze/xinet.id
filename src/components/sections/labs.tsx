"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/providers/language-provider";
import { COPY, LAB_CATEGORIES, LAB_ITEMS } from "@/lib/content";
import AnimatedContent from "@/components/reactbits/AnimatedContent";
import { LogoLoop } from "@/components/reactbits/LogoLoop";
import PixelTransition from "@/components/reactbits/PixelTransition";
import { ScrollLink } from "@/components/ui/scroll-link";
import { cn } from "@/lib/utils";

/**
 * XinetLabs — the one place allowed slightly more experimental motion.
 *
 * The index tile now previews itself: while it is on screen it alternates
 * between the experiment index and the running overview every few seconds, so
 * the section shows what it is about without needing a pointer. Under
 * preferred-reduced-motion the auto-cycle is dropped and the tile falls back
 * to the original hover/tap switch.
 *
 * The work list is a pair of slow marquee rows running in opposite directions,
 * paused under the pointer so any card can be read. It is the same LogoLoop
 * that drives the product strip, repurposed for cards: every experiment stays
 * in motion without the section growing taller than the page can carry.
 */
export function Labs() {
  const { t } = useLang();
  const tileRef = useRef<HTMLDivElement>(null);
  const [tileActive, setTileActive] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) setTileActive(false);
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  // Auto preview: flip the tile shortly after it enters the viewport, then keep
  // alternating. The first hold is shorter so arriving on the section reveals
  // the mechanism quickly; timers stop off-screen and on hidden tabs.
  useEffect(() => {
    if (reducedMotion) return;
    const el = tileRef.current;
    if (!el) return;
    let timer = 0;
    let inView = false;
    let wasIn = false;
    let on = false;
    const clear = () => {
      window.clearTimeout(timer);
      timer = 0;
    };
    const schedule = (delay: number) => {
      clear();
      if (!inView || document.hidden) return;
      timer = window.setTimeout(() => {
        on = !on;
        setTileActive(on);
        schedule(4200);
      }, delay);
    };
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        inView = entry.isIntersecting;
        if (inView && !wasIn) schedule(2400);
        else if (!inView) clear();
        wasIn = inView;
      },
      { threshold: 0.3 }
    );
    const onVisibility = () => {
      if (document.hidden) clear();
      else if (inView) schedule(1600);
    };
    io.observe(el);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      clear();
    };
  }, [reducedMotion]);

  const half = Math.ceil(LAB_ITEMS.length / 2);
  const rows = [
    LAB_ITEMS.slice(0, half).map((item, i) => ({ item, index: i + 1 })),
    LAB_ITEMS.slice(half).map((item, i) => ({ item, index: half + i + 1 })),
  ];

  return (
    <section id="labs" className="border-line scroll-mt-24 border-t py-24 md:py-32">
      <div className="shell">
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
          {/* Left: statement + categories */}
          <div className="lg:col-span-7">
            <AnimatedContent distance={26} duration={0.8} threshold={0.15}>
              <p className="eyebrow mb-5">{t(COPY.labs.eyebrow)}</p>
              <h2 className="text-ink text-[clamp(1.75rem,3.6vw,3rem)] leading-[1.08] font-semibold tracking-[-0.03em]">
                {t(COPY.labs.heading)}
              </h2>
              <p className="text-ink-muted mt-6 max-w-lg text-[1.0625rem] leading-relaxed">
                {t(COPY.labs.body)}
              </p>
            </AnimatedContent>

            <AnimatedContent distance={20} duration={0.7} delay={0.08} threshold={0.15} className="mt-11">
              <p className="eyebrow mb-5">{t(COPY.labs.categoriesLabel)}</p>
              <ul className="flex flex-wrap gap-2">
                {LAB_CATEGORIES.map((cat) => (
                  <li
                    key={cat.en}
                    className="border-line text-ink-muted hover:border-line-strong hover:text-ink rounded-full border px-3.5 py-1.5 text-[0.8125rem] transition-colors duration-300 motion-reduce:transition-none"
                  >
                    {t(cat)}
                  </li>
                ))}
              </ul>
            </AnimatedContent>

            <AnimatedContent distance={20} duration={0.7} delay={0.14} threshold={0.15} className="mt-10">
              <ScrollLink
                href="#labs-work"
                className="group/cta text-ink inline-flex items-center gap-2 text-sm font-medium underline decoration-transparent underline-offset-4 transition-colors duration-300 hover:underline motion-reduce:transition-none"
              >
                {t(COPY.labs.cta)}
                <span
                  aria-hidden="true"
                  className="inline-block transition-transform duration-300 ease-out group-hover/cta:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover/cta:translate-x-0"
                >
                  →
                </span>
              </ScrollLink>
            </AnimatedContent>
          </div>

          {/* Right: the experimental tile — the only pixel-transition surface */}
          <AnimatedContent distance={30} duration={0.85} delay={0.06} threshold={0.15} className="lg:col-span-5">
            <div ref={tileRef} className="border-line bg-surface relative overflow-hidden rounded-2xl border">
              <PixelTransition
                gridSize={9}
                pixelColor="#101316"
                animationStepDuration={0.34}
                aspectRatio="100%"
                once={false}
                active={reducedMotion ? undefined : tileActive}
                className="!h-auto !w-full !rounded-none !border-0"
                style={{ background: "transparent" }}
                firstContent={<LabTileContent tone="idle" />}
                secondContent={<LabTileContent tone="active" />}
              />
            </div>
          </AnimatedContent>
        </div>

        {/* Lab projects — real parts of the products and tools, labelled by stage */}
        <div id="labs-work" className="mt-20 scroll-mt-24">
          <AnimatedContent
            distance={20}
            duration={0.7}
            threshold={0.2}
            className="mb-8 flex flex-wrap items-end justify-between gap-3"
          >
            <p className="eyebrow">{t(COPY.labs.currentLabel)}</p>
            <p className="text-ink-subtle font-mono text-[0.6875rem] tracking-[0.08em] uppercase">
              {String(LAB_ITEMS.length).padStart(2, "0")} {t(COPY.labs.tileRunning)}
            </p>
          </AnimatedContent>

          <div
            // Fade both edges so the rows read as a wall that continues past
            // the viewport instead of two strips that were cut off.
            style={{
              maskImage:
                "linear-gradient(90deg, transparent, black 7%, black 93%, transparent)",
              WebkitMaskImage:
                "linear-gradient(90deg, transparent, black 7%, black 93%, transparent)",
            }}
            className="flex flex-col gap-4"
          >
            {rows.map((row, rowIndex) => (
              <LogoLoop
                key={rowIndex}
                logos={row.map(({ item, index }) => ({
                  node: <LabCard item={item} index={index} />,
                  ariaLabel: item.name,
                  title: item.name,
                }))}
                speed={rowIndex === 0 ? 24 : 19}
                direction={rowIndex === 0 ? "left" : "right"}
                logoHeight={15}
                gap={16}
                pauseOnHover
                ariaLabel={`${t(COPY.labs.currentLabel)} ${rowIndex + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function LabCard({
  item,
  index,
}: {
  item: (typeof LAB_ITEMS)[number];
  index: number;
}) {
  const { t } = useLang();

  return (
    <div className="border-line group/card flex h-[10.5rem] w-[21rem] flex-col rounded-xl border bg-[#0B0E11] p-5 transition-[transform,border-color,background-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-[var(--x-line-strong)] hover:bg-[#0D1115] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="flex items-center justify-between gap-3">
        <span className="border-line-strong text-ink-subtle group-hover/card:text-ink-muted rounded-full border px-2.5 py-0.5 text-[0.625rem] font-medium tracking-[0.1em] uppercase transition-colors duration-300 motion-reduce:transition-none">
          {t(item.status)}
        </span>
        <span className="text-ink-subtle font-mono text-[0.6875rem]">
          {String(index).padStart(2, "0")}
        </span>
      </div>
      <h3 className="text-ink mt-3.5 font-mono text-[0.9375rem] font-medium tracking-[-0.01em]">
        {item.name}
      </h3>
      <p className="text-ink-muted mt-2 line-clamp-3 text-[0.8125rem] leading-relaxed">
        {t(item.description)}
      </p>
    </div>
  );
}

function LabTileContent({ tone }: { tone: "idle" | "active" }) {
  const { t } = useLang();
  const preview = LAB_ITEMS.slice(0, 3);

  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col justify-between overflow-hidden p-7 sm:p-8",
        tone === "active" ? "bg-elevated" : "bg-surface"
      )}
    >
      <div className="grid-bg absolute inset-0 opacity-60" aria-hidden="true" />
      <div
        className="absolute -top-20 -left-10 h-56 w-56 rounded-full opacity-25 blur-[60px]"
        style={{
          background:
            tone === "active"
              ? "radial-gradient(circle, rgba(34,199,232,0.8) 0%, transparent 70%)"
              : "radial-gradient(circle, rgba(255,255,255,0.28) 0%, transparent 70%)",
        }}
        aria-hidden="true"
      />

      <div className="relative flex items-center justify-between">
        <span className="eyebrow">
          {t(tone === "active" ? COPY.labs.tileActiveLabel : COPY.labs.tileLabel)}
        </span>
        <span className="relative flex size-2" aria-hidden="true">
          {tone === "active" && (
            <span className="bg-accent absolute inline-flex h-full w-full rounded-full opacity-60 motion-safe:animate-ping" />
          )}
          <span
            className={cn(
              "relative inline-flex size-2 rounded-full",
              tone === "active" ? "bg-accent" : "bg-white/30"
            )}
          />
        </span>
      </div>

      {tone === "idle" ? (
        <div className="relative">
          <p className="text-ink-subtle font-mono text-[0.625rem] tracking-[0.12em] uppercase">
            {t(COPY.labs.tileIndexLabel)}
          </p>
          <ul className="mt-3">
            {preview.map((item, i) => (
              <li
                key={item.name}
                className="border-line/70 flex items-baseline justify-between gap-4 border-t py-2 first:border-t-0 first:pt-0"
              >
                <span className="flex min-w-0 items-baseline gap-3">
                  <span className="text-ink-subtle font-mono text-[0.625rem]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="text-ink truncate font-mono text-[0.8125rem]">
                    {item.name}
                  </span>
                </span>
                <span className="text-ink-subtle shrink-0 font-mono text-[0.625rem] tracking-[0.06em] uppercase">
                  {t(item.status)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="relative">
          <p className="text-ink-subtle font-mono text-[0.625rem] tracking-[0.12em] uppercase">
            {t(COPY.labs.tileRunning)}
          </p>
          <div className="mt-1.5 flex items-baseline gap-2.5">
            <span className="text-accent font-mono text-[3.25rem] leading-none tracking-[-0.04em]">
              {String(LAB_ITEMS.length).padStart(2, "0")}
            </span>
            <span className="text-ink-muted font-mono text-[0.8125rem]">
              / {String(LAB_ITEMS.length).padStart(2, "0")}
            </span>
          </div>
          <div className="mt-5 flex gap-1.5" aria-hidden="true">
            {LAB_ITEMS.map((item, i) => (
              <span
                key={item.name}
                className="bg-accent/30 h-1 flex-1 rounded-full motion-safe:animate-pulse"
                style={{ animationDelay: `${i * 180}ms` }}
              />
            ))}
          </div>
        </div>
      )}

      <div className="relative flex items-center justify-between gap-4">
        <p className="text-ink-subtle font-mono text-[0.625rem] tracking-[0.08em] uppercase">
          {t(tone === "idle" ? COPY.labs.tilePreview : COPY.labs.currentLabel)}
        </p>
        <span className="text-ink-subtle font-mono text-[0.625rem]" aria-hidden="true">
          XN—LB
        </span>
      </div>
    </div>
  );
}
