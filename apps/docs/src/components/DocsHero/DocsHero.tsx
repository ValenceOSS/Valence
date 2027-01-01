import { useReducedMotionConfig } from "motion/react";
import { DitherGradient } from "@ValenceLabs/core/components/DitherGradient/DitherGradient";
import { DITHER_STOPS } from "@ValenceLabs/core/components/DitherGradient/DITHER_STOPS";
import { cn } from "@ValenceLabs/core/functions/cn";
import { ON_DARK } from "@ValenceLabs/screens/site/ON_DARK";
import type { DocsHeroProps } from "@ValenceDocs/components/DocsHero/DocsHero.types";

const HERO_STOPS = DITHER_STOPS.toReversed();

/**
 * The dithered blue band a page outside the reading column opens on, like the main site's, with what
 * it is, a line about it and where to go next, centred.
 *
 * @param eyebrow - A small line above the title.
 * @param title - What the page is.
 * @param description - A line or two about it.
 * @param actions - Where to go next.
 */
const DocsHero = ({ eyebrow, title, description, actions }: DocsHeroProps) => {
  const prefersReducedMotion = useReducedMotionConfig();

  return (
    <section className={cn(ON_DARK, "relative isolate overflow-hidden bg-[var(--home-card)]")}>
      <DitherGradient
        isShown
        isFromTop
        isFrozen={prefersReducedMotion === true}
        stops={HERO_STOPS}
        className="absolute inset-0 -z-10"
      />

      <div className="flex w-full flex-col items-center gap-5 px-6 pb-14 pt-[clamp(9.5rem,11vw,11rem)] text-center sm:px-8 sm:pb-20">
        {eyebrow === undefined ? null : (
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-text/70">{eyebrow}</p>
        )}

        <h1 className="max-w-[20ch] text-balance text-[clamp(2.5rem,4.4vw,4.25rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-text">
          {title}
        </h1>

        <p className="max-w-[38rem] text-balance text-lg leading-relaxed text-text/75 sm:text-pretty">
          {description}
        </p>

        <div className="flex flex-wrap justify-center gap-3 pt-3">{actions}</div>
      </div>
    </section>
  );
};

DocsHero.displayName = "DocsHero";

export { DocsHero };
