import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotionConfig } from "motion/react";
import type { Transition } from "motion/react";
import { WordReveal } from "@ValenceLabs/core/components/WordReveal/WordReveal";
import { BrandLogo } from "@ValenceScreens/components/BrandLogo/BrandLogo";
import { StackingMark } from "@ValenceLabs/core/components/StackingMark/StackingMark";
import { liquidSpring } from "@ValenceLabs/core/animations/liquidSpring";
import { stillTransition } from "@ValenceLabs/core/animations/stillTransition";
import type { BrandMarkProps } from "@ValenceScreens/components/BrandMark/BrandMark.types";
import { useQuery } from "@tanstack/react-query";
import { appearanceQueries } from "@ValenceClient/query/appearanceQueries";
import { t } from "@ValenceI18n/t";

const LOOKS = {
  md: {
    mark: 28,
    cap: "h-[0.875rem]",
    word: "ps-[0.25em] pe-[0.08em] text-xl font-wordmark font-[800] tracking-[-0.045em]",
  },
  sm: {
    mark: 24,
    cap: "h-[0.7rem]",
    word: "ps-[0.25em] pe-[0.08em] text-base font-wordmark font-[800] tracking-[-0.045em]",
  },
} as const;

const LANDS_BY_MS = 1600;

const DIMS_IN_FLIGHT = { opacity: [1, 0.4, 1] };

const BRIGHTENS: Transition = {
  duration: 0.65,
  times: [0, 0.25, 1],
  ease: "easeInOut",
};

/**
 * The mark at the start of the bar, and the name beside it — the server's own, where an administrator
 * gave it a name and a logo in place of Valence's. The mark flies here from whatever screen
 * held it while the app was getting ready; only once it has landed does the name write itself in, the
 * space for it springing open from the mark and each letter rising into place after the one before.
 * It arrives already stacked, having been seen stacking there, and dims as it sets off and brightens
 * as it lands. That is done here rather than by the fade a shared element has of its own, which stops
 * partway when the page is drawn again mid-flight and leaves the mark dim until it snaps bright.
 * Where the mark had nowhere to fly from, the name follows as soon as the bar is up. Once written it
 * stays, and for somebody who asked for less motion it is simply there. Once landed the mark leaves
 * the place it travels under, so moving between pages never sends it flying again.
 *
 * @param hasMark - Whether the bar draws the mark itself, rather than leaving room for one still on
 *   its way from a screen held over the app.
 * @param marksPlace - The name the mark travels under, shared with the screen it flies from.
 * @param size - How large the mark and name are drawn: the bar's, or the smaller one a sidebar wants.
 */
const BrandMark = ({ hasMark, marksPlace, size = "md" }: BrandMarkProps) => {
  const look = LOOKS[size];
  const isStill = useReducedMotionConfig() === true;
  const [hasLanded, setHasLanded] = useState(isStill);
  const [isHandedOver] = useState(!hasMark);
  const isFlyingRef = useRef(false);
  const brand = useQuery(appearanceQueries.appearance()).data?.brand;
  const word = brand?.name ?? t("common.valence");
  const mark =
    (brand?.logo ?? null) === null ? (
      <StackingMark isStacked={isHandedOver} className={look.cap} />
    ) : (
      <BrandLogo logo={brand?.logo ?? null} size={look.mark} />
    );

  useEffect(() => {
    if (!hasMark || hasLanded) {
      return;
    }

    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        if (!isFlyingRef.current) {
          setHasLanded(true);
        }
      });
    });

    const atTheLatest = window.setTimeout(() => {
      isFlyingRef.current = false;
      setHasLanded(true);
    }, LANDS_BY_MS);

    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      window.clearTimeout(atTheLatest);
    };
  }, [hasMark, hasLanded]);

  return (
    <>
      {hasMark ? (
        <motion.span
          {...(hasLanded ? {} : { layoutId: marksPlace })}
          layoutCrossfade={false}
          transition={{ layout: isStill ? stillTransition : liquidSpring }}
          onLayoutAnimationStart={() => {
            isFlyingRef.current = true;
          }}
          onLayoutAnimationComplete={() => {
            isFlyingRef.current = false;
            setHasLanded(true);
          }}
          className="flex items-center"
        >
          <motion.span
            {...(isHandedOver && !isStill
              ? { animate: DIMS_IN_FLIGHT, transition: BRIGHTENS }
              : {})}
            className="flex items-center"
          >
            {mark}
          </motion.span>
        </motion.span>
      ) : (
        <span aria-hidden className="flex items-center opacity-0">
          {mark}
        </span>
      )}

      <span className="sr-only">{word}</span>

      <WordReveal
        word={word}
        isShown={hasLanded}
        className="hidden sm:flex"
        wordClassName={look.word}
      />
    </>
  );
};

BrandMark.displayName = "BrandMark";

export { BrandMark };
