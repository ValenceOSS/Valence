"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { usePathname } from "next/navigation";
import { SiteFooter } from "@ValenceLabs/screens/site/SiteFooter";
import { SiteNav } from "@ValenceLabs/screens/site/SiteNav";
import { SiteStart } from "@ValenceLabs/screens/site/SiteStart";
import { MetricsHero } from "@ValenceMetrics/components/MetricsHero/MetricsHero";
import { MetricsLink } from "@ValenceMetrics/components/MetricsLink/MetricsLink";
import type { MetricsShellProps } from "@ValenceMetrics/components/MetricsShell/MetricsShell.types";

const ARRIVE = { duration: 0.4, ease: [0.23, 1, 0.32, 1] } as const;

const LEAVE = { duration: 0.14, ease: "easeOut" } as const;

/**
 * What every page of the statistics site sits in: the bar every Valence site carries, clear over
 * the opening card, the page across the full width beneath it, fading out as another is chosen and in
 * as it arrives, and the call to get started and the
 * footer every Valence site closes on.
 *
 * @param starCount - How many people have starred the project, where it is known.
 * @param children - The page.
 */
const MetricsShell = ({ starCount, children }: MetricsShellProps) => {
  const here = usePathname();
  const isStill = useReducedMotionConfig() === true;
  const [goingTo, setGoingTo] = useState<string | null>(null);

  if (goingTo === here) {
    setGoingTo(null);
  }

  return (
    <div className="relative z-0 flex min-h-dvh flex-col bg-[var(--home-back)] text-text">
      <SiteNav here="metrics" pathname={here} InSiteLink={MetricsLink} starCount={starCount} />

      <main className="flex w-full flex-1 flex-col">
        <MetricsHero place={goingTo ?? here} onLeave={setGoingTo} />

        <AnimatePresence initial={false}>
          <motion.div
            key={here}
            initial={{ opacity: 0, y: isStill ? 0 : 16 }}
            animate={{ opacity: goingTo === null ? 1 : 0, y: 0 }}
            transition={goingTo === null ? ARRIVE : LEAVE}
            className="flex flex-1 flex-col"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      <SiteStart here="metrics" InSiteLink={MetricsLink} />
      <SiteFooter here="metrics" InSiteLink={MetricsLink} />
    </div>
  );
};

MetricsShell.displayName = "MetricsShell";

export { MetricsShell };
