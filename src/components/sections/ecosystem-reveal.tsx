"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useLang } from "@/components/providers/language-provider";
import { COPY, PRODUCTS, PROJECT_DETAILS } from "@/lib/content";
import AnimatedContent from "@/components/reactbits/AnimatedContent";
import { ScrollReveal } from "@/components/reactbits/ScrollReveal";
import {
  PassageGallery,
  type PassageGalleryItem,
} from "@/components/reactbits/PassageGallery";

/**
 * EcosystemReveal — every product capture on the walls of one tunnel.
 *
 * The section used to be a card grid; the captures now glide past in a photo
 * corridor (see PassageGallery), which says "different products, one direction"
 * with the section's own content instead of illustrating it. All captures are
 * present, so Arus and every live site are in frame, and the link row beneath
 * keeps each product reachable without depending on the animation.
 */
export function EcosystemReveal() {
  const { t } = useLang();
  const panelRef = useRef<HTMLDivElement>(null);

  // The corridor arrives with the scroll: the panel rises out of the fold while
  // the page moves it to its reading position. No tilt, no rotation — just a
  // clean lift and settle. Reduced-motion users get the panel at rest.
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.style.willChange = "transform, opacity";
    let raf = 0;
    let done = false;
    const update = () => {
      raf = 0;
      if (done) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = vh;
      const end = vh * 0.58;
      const p = Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
      if (p >= 1) {
        // Settled: hand the panel back to the browser so scrolling later in
        // the page neither writes styles nor keeps a compositor layer alive.
        el.style.transform = "";
        el.style.opacity = "";
        el.style.willChange = "auto";
        done = true;
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        return;
      }
      const e = 1 - Math.pow(1 - p, 3);
      el.style.transform = `translate3d(0, ${((1 - e) * 52).toFixed(2)}px, 0) scale(${(0.976 + 0.024 * e).toFixed(4)})`;
      el.style.opacity = (0.6 + 0.4 * e).toFixed(3);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    if (!done) {
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
    }
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const seen = new Set<string>();
  const items: PassageGalleryItem[] = PRODUCTS.flatMap((product) => {
    const detail = PROJECT_DETAILS.find((entry) => entry.id === product.id);
    return [
      {
        src: product.shot,
        alt: t(product.shotAlt),
        title: product.name,
        caption: t(product.category),
      },
      ...(detail?.gallery ?? []).map((shot) => ({
        src: shot.src,
        alt: t(shot.caption),
        title: product.name,
        caption: t(shot.caption),
      })),
    ];
  }).filter((item) => {
    if (seen.has(item.src)) return false;
    seen.add(item.src);
    return true;
  });

  return (
    <section id="ecosystem" className="relative pt-16 pb-24 md:pt-24 md:pb-32">
      <div className="shell">
        <div className="mb-12 max-w-2xl md:mb-16">
          <AnimatedContent distance={20} duration={0.7} threshold={0.15}>
            <p className="eyebrow">{t(COPY.ecosystem.eyebrow)}</p>
          </AnimatedContent>
          <ScrollReveal
            as="h2"
            baseOpacity={0.16}
            blurStrength={6}
            containerClassName="!my-0 !mt-5"
            textClassName="!text-[clamp(1.75rem,3.4vw,2.75rem)] !leading-[1.12] !font-semibold !tracking-[-0.03em] !text-ink"
          >
            {t(COPY.ecosystem.heading)}
          </ScrollReveal>
          <AnimatedContent distance={20} duration={0.75} threshold={0.15} delay={0.08}>
            <p className="text-ink-muted mt-5 max-w-xl text-[1.0625rem] leading-relaxed">
              {t(COPY.ecosystem.body)}
            </p>
          </AnimatedContent>
        </div>

        <div ref={panelRef}>
          <div
            role="img"
            aria-label={t(COPY.ecosystem.galleryLabel)}
            className="relative overflow-hidden rounded-2xl border border-[var(--x-line)] bg-[#080A0C]"
          >
            <PassageGallery
              items={items}
              photoFill={0.48}
              floorFill={0.22}
              closeLabel={t(COPY.ecosystem.close)}
              soundEnableLabel={t(COPY.ecosystem.soundEnable)}
              soundDisableLabel={t(COPY.ecosystem.soundDisable)}
              soundHint={t(COPY.ecosystem.soundHint)}
              className="h-[26rem] sm:h-[32rem] lg:h-[37rem]"
            />
            {/* Vignette so the corridor melts into the panel edges instead of
                ending on a hard crop. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(120% 92% at 50% 50%, transparent 55%, rgba(8, 10, 12, 0.9) 100%)",
              }}
            />
          </div>
        </div>

        <p className="text-ink-subtle mt-5 text-center text-[0.8125rem] leading-relaxed">
          {t(COPY.ecosystem.hint)}
        </p>

        <ul
          aria-label={t(COPY.ecosystem.projectsLabel)}
          className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-3"
        >
          {PRODUCTS.map((product) => (
            <li key={product.id} className="flex items-baseline gap-1.5">
              <Link
                href={`/projects/${product.id}`}
                className="text-ink-muted hover:text-ink text-sm font-medium tracking-[-0.01em] underline decoration-transparent underline-offset-4 transition-colors hover:decoration-current motion-reduce:transition-none"
              >
                {product.name}
              </Link>
              {product.url && (
                <a
                  href={product.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${product.name} · ${t(COPY.products.liveSite)}`}
                  className="text-accent hover:text-ink-muted text-xs transition-colors motion-reduce:transition-none"
                >
                  ↗
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
