"use client";

import Link from "next/link";
import { useLang } from "@/components/providers/language-provider";
import { COPY, PRODUCTS, PROJECT_DETAILS } from "@/lib/content";
import { Reveal } from "@/components/ui/reveal";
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
    <section id="ecosystem" className="relative py-24 md:py-32">
      <div className="shell">
        <Reveal className="mb-12 max-w-2xl md:mb-16">
          <p className="eyebrow mb-5">{t(COPY.ecosystem.eyebrow)}</p>
          <h2 className="text-ink text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.1] font-semibold tracking-[-0.03em]">
            {t(COPY.ecosystem.heading)}
          </h2>
          <p className="text-ink-muted mt-5 max-w-xl text-[1.0625rem] leading-relaxed">
            {t(COPY.ecosystem.body)}
          </p>
        </Reveal>

        <Reveal>
          <div
            role="img"
            aria-label={t(COPY.ecosystem.galleryLabel)}
            className="relative overflow-hidden rounded-2xl border border-[var(--x-line)] bg-[#080A0C]"
          >
            <PassageGallery
              items={items}
              closeLabel={t(COPY.ecosystem.close)}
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
        </Reveal>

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
