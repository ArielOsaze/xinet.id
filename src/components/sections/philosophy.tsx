"use client";

import { useLang } from "@/components/providers/language-provider";
import { COPY } from "@/lib/content";
import ScrollFloat from "@/components/reactbits/ScrollFloat";
import ScrollVelocity from "@/components/reactbits/ScrollVelocity";
import AnimatedContent from "@/components/reactbits/AnimatedContent";

/**
 * Philosophy — one editorial statement, given room to breathe.
 *
 * The heading is a ReactBits ScrollFloat: each word rises out of its own
 * baseline and settles as the section enters, so the sentence assembles itself
 * while the visitor scrolls into it. The closing line runs as a ScrollVelocity
 * marquee whose speed reacts to the scroll, and the body settles in just after
 * the heading. Reduced-motion users still get the full sentence: ScrollFloat's
 * words end at their resting state, and the global CSS rule neutralises the
 * marquee transform.
 */
export function Philosophy() {
  const { t } = useLang();

  return (
    <section className="py-28 md:py-40">
      <div className="shell mx-auto max-w-4xl text-center">
        <ScrollFloat
          as="h2"
          animationDuration={0.95}
          stagger={0.045}
          scrollStart="top 88%"
          scrollEnd="center 55%"
          containerClassName="!my-0"
          textClassName="!text-[clamp(1.75rem,4.4vw,3.5rem)] !leading-[1.14] !font-semibold !text-ink !tracking-[-0.035em]"
        >
          {t(COPY.philosophy.heading)}
        </ScrollFloat>

        <AnimatedContent
          distance={26}
          duration={0.9}
          threshold={0.18}
          className="mx-auto mt-10 max-w-2xl"
        >
          <p className="text-ink-muted text-[1.0625rem] leading-relaxed">
            {t(COPY.philosophy.body)}
          </p>
        </AnimatedContent>
      </div>

      {/* Scroll-reactive marquee. Kept to a single line so it reads as a
          statement rather than decoration. */}
      <div className="mt-16 md:mt-20">
        <ScrollVelocity
          texts={[t(COPY.philosophy.statement)]}
          velocity={38}
          numCopies={8}
          damping={55}
          stiffness={320}
          velocityMapping={{ input: [0, 1000], output: [0, 3] }}
          className="text-ink-subtle !text-[clamp(1rem,1.7vw,1.35rem)] !font-normal !tracking-[-0.01em]"
          scrollerClassName="!text-[clamp(1rem,1.7vw,1.35rem)] !font-normal !leading-normal"
        />
      </div>
    </section>
  );
}
