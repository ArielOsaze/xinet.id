"use client";

import { useLang } from "@/components/providers/language-provider";
import { COPY } from "@/lib/content";
import { Reveal } from "@/components/ui/reveal";
import { BuiltByXinet } from "@/components/brand/built-by-xinet";
import ScrollReveal from "@/components/reactbits/ScrollReveal";
import AnimatedContent from "@/components/reactbits/AnimatedContent";

/**
 * AboutXinet — kept deliberately short. No filler, no invented history,
 * no numbers we cannot stand behind.
 *
 * The heading is a ScrollReveal: words come up out of a dim, blurred state as
 * the section scrolls in. The body follows, then the signature fades in last.
 */
export function About() {
  const { t, lang } = useLang();

  return (
    <section id="about" className="shell scroll-mt-24 py-24 md:py-32">
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-3">
          <Reveal>
            <p className="eyebrow lg:sticky lg:top-32">{t(COPY.about.eyebrow)}</p>
          </Reveal>
        </div>

        <div className="lg:col-span-9">
          <ScrollReveal
            baseOpacity={0.14}
            enableBlur
            blurStrength={5}
            containerClassName="!my-0"
            textClassName="!text-[clamp(1.75rem,3.6vw,3rem)] !leading-[1.1] !font-semibold !tracking-[-0.03em] !text-ink"
          >
            {t(COPY.about.heading)}
          </ScrollReveal>

          <AnimatedContent distance={22} duration={0.8} delay={0.05} threshold={0.15} className="mt-7">
            <p className="text-ink-muted max-w-2xl text-[1.0625rem] leading-relaxed">
              {t(COPY.about.body)}
            </p>
          </AnimatedContent>

          <Reveal delay={100} className="mt-12">
            <BuiltByXinet lang={lang} />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
