"use client";

import { usePathname } from "next/navigation";
import { SiteFooter } from "@ValenceUI/SiteFooter";
import { SiteNav } from "@ValenceUI/SiteNav";
import { SiteStart } from "@ValenceUI/SiteStart";
import { MetricsLink } from "@ValenceMetrics/components/MetricsLink/MetricsLink";
import type { MetricsShellProps } from "@ValenceMetrics/components/MetricsShell/MetricsShell.types";

/**
 * What every page of the statistics site sits in: the bar every Valence site carries, clear over
 * the page's opening card, the page across the full width, and the call to get started and the
 * footer every Valence site closes on.
 *
 * @param starCount - How many people have starred the project, where it is known.
 * @param children - The page.
 */
const MetricsShell = ({ starCount, children }: MetricsShellProps) => {
  const here = usePathname();

  return (
    <div className="relative z-0 flex min-h-dvh flex-col bg-[var(--home-back)] text-text">
      <SiteNav here="metrics" pathname={here} InSiteLink={MetricsLink} starCount={starCount} />

      <main className="flex w-full flex-1 flex-col">{children}</main>

      <SiteStart here="metrics" InSiteLink={MetricsLink} />
      <SiteFooter here="metrics" InSiteLink={MetricsLink} />
    </div>
  );
};

MetricsShell.displayName = "MetricsShell";

export { MetricsShell };
