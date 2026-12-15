'use client';

import { ChartBar as ChartBarIcon } from '@keyline-icons/react';
import { BarList } from '@ValenceUI/BarList';
import { Link } from '@ValenceUI/Link';
import { NothingHere } from '@ValenceUI/NothingHere';
import { TrendChart } from '@ValenceUI/TrendChart';
import { MetricFigure } from '@ValenceMetrics/components/MetricFigure/MetricFigure';
import { MetricsHero } from '@ValenceMetrics/components/MetricsHero/MetricsHero';
import { MetricsSection } from '@ValenceMetrics/components/MetricsSection/MetricsSection';
import { ShareCard } from '@ValenceMetrics/components/ShareCard/ShareCard';
import { TELEMETRY_DOCS_URL } from '@ValenceMetrics/constants/TELEMETRY_DOCS_URL';
import { formatCount } from '@ValenceMetrics/format/formatCount';
import { formatDay } from '@ValenceMetrics/format/formatDay';
import type { StatsDashboardProps } from './StatsDashboard.types';

const RECENT_RELEASES = 8;

const MORE_THAN_ONE = 'A server can have more than one, so these can add up to more than 100%.';

const GRID = 'grid gap-3 md:grid-cols-2 xl:grid-cols-4';

const SURFACE = 'flex flex-col gap-4 rounded-xl bg-[var(--home-card)] p-4 sm:p-5';

const SURFACE_TITLE = 'text-[0.9375rem] font-semibold tracking-[-0.01em] text-text';

/**
 * The public statistics, set like getvalence.app's home page: a dithered blue card saying what
 * the figures are, then full-width bands for how many Valence servers report and how often Valence
 * has been downloaded, and for what the servers run on and hold, each a ranked list of shares on a
 * plain rounded surface.
 *
 * @param stats - The figures, summed up from the reports.
 * @param downloads - How often each release has been downloaded.
 */
const StatsDashboard = ({ stats, downloads }: StatsDashboardProps) => {
  const latest = downloads.releases[0];
  const busiest = Math.max(1, ...stats.trend.map(({ installs }) => installs));

  return (
    <>
      <MetricsHero
        title="How Valence is run"
        description={
          <p>
            Once a day, each Valence server whose owner turned it on sends one anonymous report
            about the machine it runs on and the rough size of its library. It never says what is in
            the library, who watches it or where the server is. These are the totals across every
            server that reported in the last 30 days. Reporting is off unless a server’s owner turns
            it on, in Settings or while setting it up.
          </p>
        }
        actions={
          <>
            <Link href={TELEMETRY_DOCS_URL}>Exactly what is sent</Link>
            <Link href="/about">About this data</Link>
            <Link href="/api/v1/stats">The figures as JSON</Link>
          </>
        }
      />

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
              value={downloads.isKnown ? formatCount(downloads.total) : '–'}
              detail="All releases, GitHub"
            />
            <MetricFigure
              label="Latest release"
              value={latest === undefined ? '–' : latest.tag}
              detail={
                latest === undefined
                  ? 'Not known yet'
                  : `${formatCount(latest.downloads)} ${latest.downloads === 1 ? 'download' : 'downloads'}`
              }
            />
          </div>

          <div className="grid gap-3 lg:grid-cols-3">
            <section
              aria-label="Active servers over the last 90 days"
              className={`${SURFACE} min-h-80 lg:col-span-2`}
            >
              <h3 className={SURFACE_TITLE}>Active servers over the last 90 days</h3>
              <TrendChart
                values={stats.trend.map(({ installs }) => installs)}
                ceiling={Math.ceil(busiest * 1.15)}
                label="Active servers over the last 90 days"
                fills
                tipOf={(at) => {
                  const day = stats.trend[at];

                  return day === undefined
                    ? null
                    : `${formatDay(day.day)}: ${formatCount(day.installs)} active`;
                }}
                caption="Each day counts the servers that reported in the 30 days up to it."
              />
            </section>

            <section aria-label="Downloads by release" className={SURFACE}>
              <h3 className={SURFACE_TITLE}>Downloads by release</h3>
              <div className="-mx-2">
                <BarList
                  items={downloads.releases
                    .slice(0, RECENT_RELEASES)
                    .map(({ tag, downloads: count }) => ({
                      id: tag,
                      label: tag,
                      value: count,
                    }))}
                  label="Downloads by release"
                  heading="Release"
                  valueHeading="Downloads"
                  emptyMessage="GitHub could not be asked just now."
                  figureOf={({ value }) => formatCount(value)}
                  fill="solid"
                />
              </div>
            </section>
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
            <div className={GRID}>
              <ShareCard title="Version" rows={stats.versions} />
              <ShareCard title="How it is installed" rows={stats.installMethods} />
              <ShareCard title="Database" rows={stats.databases} />
              <ShareCard
                isExclusive={false}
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
              <ShareCard
                isExclusive={false}
                title="Graphics maker"
                rows={stats.gpuVendors}
                note={MORE_THAN_ONE}
              />
              <ShareCard
                isExclusive={false}
                title="Graphics cards"
                rows={stats.gpuModels}
                note={MORE_THAN_ONE}
              />
              <ShareCard
                isExclusive={false}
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
            <NothingHere
              of={ChartBarIcon}
              title="Not enough reports yet"
              detail="The figures appear once at least three servers have reported, so that no one server can be picked out."
              isCompact
            />
          </div>
        </MetricsSection>
      )}
    </>
  );
};

StatsDashboard.displayName = 'StatsDashboard';

export { StatsDashboard };
