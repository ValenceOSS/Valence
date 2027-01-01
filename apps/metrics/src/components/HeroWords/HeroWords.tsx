"use client";

import { useRouter } from "next/navigation";
import { motion, useReducedMotionConfig } from "motion/react";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { revealVariants } from "@ValenceLabs/core/animations/revealVariants";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { TELEMETRY_DOCS_URL } from "@ValenceMetrics/constants/TELEMETRY_DOCS_URL";
import type { HeroWordsProps } from "@ValenceMetrics/components/HeroWords/HeroWords.types";

const STATISTICS = {
  title: "How Valence is run",
  detail:
    "Once a day, each Valence server whose owner turned it on sends one anonymous report about the machine it runs on and the rough size of its library. It never says what is in the library, who watches it or where the server is. These are the totals across every server that reported in the last 30 days. Reporting is off unless a server’s owner turns it on, in Settings or while setting it up.",
};

const ABOUT = {
  title: "About this data",
  detail:
    "Valence is built by people who cannot see how it is used. These figures are how they find out which systems to test on, which graphics hardware to support and when an old version can be left behind, without asking anybody to give up anything about themselves.",
};

const NOT_HERE = {
  title: "That page is not here",
  detail: "It may have moved, or the address may be mistyped.",
};

/**
 * What the opening card says about a page: its name, a line or two about it and, on the statistics
 * themselves, where to go next. An address that is no page of the site is told so. Each part
 * arrives after the one before it.
 *
 * @param place - The page.
 * @param onLeave - Told which page is on its way in, as soon as it is chosen.
 */
const HeroWords = ({ place, onLeave }: HeroWordsProps) => {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotionConfig();
  const isStatistics = place === "/";
  const words = isStatistics ? STATISTICS : place === "/about" ? ABOUT : NOT_HERE;
  const arrives = {
    variants: revealVariants(prefersReducedMotion),
    transition: revealTransition(prefersReducedMotion, "heavy"),
  };

  return (
    <>
      <motion.h1
        {...arrives}
        className="max-w-[20ch] text-balance text-[clamp(2.5rem,4.4vw,4.25rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-text"
      >
        {words.title}
      </motion.h1>

      <motion.p
        {...arrives}
        className="max-w-[40rem] text-pretty text-base leading-relaxed text-text-muted sm:text-lg"
      >
        {words.detail}
      </motion.p>

      {isStatistics ? (
        <motion.div
          {...arrives}
          className="flex flex-wrap justify-center gap-x-5 gap-y-1 pt-2 text-sm"
        >
          <Link href={TELEMETRY_DOCS_URL} className="max-sm:py-2">
            Exactly what is sent
          </Link>
          <Link
            href="/about"
            className="max-sm:hidden"
            onNavigate={() => {
              onLeave("/about");
              router.push("/about", { scroll: false });
            }}
          >
            About this data
          </Link>
          <Link href="/api/v1/stats" className="max-sm:py-2">
            The figures as JSON
          </Link>
        </motion.div>
      ) : null}
    </>
  );
};

HeroWords.displayName = "HeroWords";

export { HeroWords };
