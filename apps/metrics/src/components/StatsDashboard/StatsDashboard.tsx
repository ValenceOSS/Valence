"use client";

import { ChartBar as ChartBarIcon } from "@keyline-icons/react";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { ChartTipHeading } from "@ValenceLabs/graphs/components/ChartTipHeading/ChartTipHeading";
import { ChartTipRow } from "@ValenceLabs/graphs/components/ChartTipRow/ChartTipRow";
import { TrendChart } from "@ValenceLabs/graphs/components/TrendChart/TrendChart";
import { MetricFigure } from "@ValenceMetrics/components/MetricFigure/MetricFigure";
import { MetricsSection } from "@ValenceMetrics/components/MetricsSection/MetricsSection";
import { ShareCard } from "@ValenceMetrics/components/ShareCard/ShareCard";
import { formatCount } from "@ValenceMetrics/format/formatCount";
import { releaseShares } from "@ValenceMetrics/downloads/releaseShares";
import { formatDay } from "@ValenceMetrics/format/formatDay";
import type { StatsDashboardProps } from "@ValenceMetrics/components/StatsDashboard/StatsDashboard.types";

const RECENT_RELEASES = 8;

const MORE_THAN_ONE = "A server can have more than one, so these can add up to more than 100%.";

const GRID = "grid gap-3 md:grid-cols-2 xl:grid-cols-4";

const SURFACE = "flex flex-col gap-4 rounded-xl bg-[var(--home-card)] p-5 sm:p-6";

const SURFACE_TITLE = "text-[0.9375rem] font-semibold tracking-[-0.01em] text-text";

/**
 * The public statistics, set like getvalence.app's home page: full-width bands for how many Valence servers report and how often Valence
 * has been downloaded, and for what the servers run on and hold, each a ranked list of shares on a
 * plain rounded surface.
 *
 * @param stats - The figures, summed up from the reports.
 * @param downloads - How often each release has been downloaded.
 */
const StatsDashboard = ({ stats, downloads }: StatsDashboardProps) => {
  const latest = downloads.releases[0];
  const releasesShares = releaseShares(downloads.releases.slice(0, RECENT_RELEASES));
  const busiest = Math.max(1, ...stats.trend.map(({ installs }) => installs));
  const ceiling = Math.ceil((busiest * 1.1) / 10) * 10;

  return (
    <>
      <MetricsSection
        id="metrics-overview"
        title="At a glance"
        description="Servers that reported in the last 30 days, and downloads from GitHub."
      >
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricFigure
              label="Active servers"
              value={formatCount(stats.activeInstalls)}
              detail="In the last 30 days"
            />
            <MetricFigure
              label="Reported today"
              value={formatCount(stats.reportedToday)}
              detail="In the last 24 hours"
            />
            <MetricFigure
              label="Downloads"
              value={downloads.isKnown ? formatCount(downloads.total) : "–"}
              detail="All releases, GitHub"
            />
            <MetricFigure
              label="Latest release"
              value={latest === undefined ? "–" : latest.tag}
              detail={
                latest === undefined
                  ? "Not known yet"
                  : `${formatCount(latest.downloads)} ${latest.downloads === 1 ? "download" : "downloads"}`
              }
            />
          </div>

          <div className="grid gap-3 lg:grid-cols-3">
            <section
              aria-label="Active servers over the last 90 days"
              className={`${SURFACE} min-h-72 sm:min-h-80 lg:col-span-2`}
            >
              <h3 className={SURFACE_TITLE}>Active servers over the last 90 days</h3>
              <TrendChart
                values={stats.trend.map(({ installs }) => installs)}
                ceiling={ceiling}
                gridLines={[0, ceiling / 2, ceiling]}
                tickOf={formatCount}
                label="Active servers over the last 90 days"
                height="fill"
                className="min-h-40"
                tipOf={(at) => {
                  const day = stats.trend[at];

                  return day === undefined ? null : (
                    <>
                      <ChartTipHeading>{formatDay(day.day)}</ChartTipHeading>
                      <ChartTipRow colour="var(--color-accent)" label="Active">
                        {formatCount(day.installs)}
                      </ChartTipRow>
                    </>
                  );
                }}
              />
              <p className="text-xs text-text-muted">
                Each day counts the servers that reported in the 30 days up to it.
              </p>
            </section>

            <ShareCard
              title="Downloads by release"
              rows={releasesShares}
              note={`Each release's share of the downloads of the last ${RECENT_RELEASES.toString()}.`}
              emptyMessage="GitHub could not be asked just now."
            />
          </div>
        </div>
      </MetricsSection>

      {stats.isEnoughToShow ? (
        <>
          <MetricsSection
            id="metrics-software"
            title="The software"
            description="Which version, how it was installed, and where it is watched."
            ground="features"
          >
            <div className="grid gap-3 md:grid-cols-3">
              <ShareCard title="Version" rows={stats.versions} />
              <ShareCard title="How it is installed" rows={stats.installMethods} />
              <ShareCard
                title="Apps people watch on"
                rows={stats.clients}
                note="Servers that saw each kind of app in the last 30 days. Most see more than one."
              />
            </div>
          </MetricsSection>

          <MetricsSection
            id="metrics-machines"
            title="The machines"
            description="The systems, processors, memory and graphics the servers run on."
          >
            <div className={GRID}>
              <ShareCard title="Operating system" rows={stats.platforms} />
              <ShareCard title="Architecture" rows={stats.architectures} />
              <ShareCard title="Processor maker" rows={stats.cpuVendors} />
              <ShareCard title="Processor cores" rows={stats.cores} />
              <ShareCard title="Memory" rows={stats.memory} />
              <ShareCard title="Graphics maker" rows={stats.gpuVendors} note={MORE_THAN_ONE} />
              <ShareCard title="Graphics cards" rows={stats.gpuModels} note={MORE_THAN_ONE} />
              <ShareCard
                title="Hardware video acceleration"
                rows={stats.accels}
                note={MORE_THAN_ONE}
              />
            </div>
          </MetricsSection>

          <MetricsSection
            id="metrics-libraries"
            title="The libraries"
            description="Roughly how much each server holds, as ranges."
            ground="features"
          >
            <div className={GRID}>
              <ShareCard title="Films" rows={stats.library.films} />
              <ShareCard title="Episodes" rows={stats.library.episodes} />
              <ShareCard title="Music tracks" rows={stats.library.tracks} />
              <ShareCard title="Books" rows={stats.library.books} />
            </div>
          </MetricsSection>
        </>
      ) : (
        <MetricsSection id="metrics-servers" title="What the servers run on" ground="features">
          <div className="rounded-xl bg-[var(--home-card)] p-4 sm:p-5">
            <EmptyState
              icon={ChartBarIcon}
              title="Not enough reports yet"
              detail="The figures appear once at least three servers have reported, so that no one server can be picked out."
              size="compact"
            />
          </div>
        </MetricsSection>
      )}
    </>
  );
};

StatsDashboard.displayName = "StatsDashboard";

export { StatsDashboard };
