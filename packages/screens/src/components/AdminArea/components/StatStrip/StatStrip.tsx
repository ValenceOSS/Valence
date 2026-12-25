import { Card } from '@ValenceLabs/core/components/Card/Card';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import { Sparkline } from '@ValenceLabs/graphs/components/Sparkline/Sparkline';
import { PanelCardInfo } from '@ValenceScreens/components/PanelCardInfo/PanelCardInfo';
import type { StatStripProps } from './StatStrip.types';
import { say } from '@ValenceI18n/say';

const COLUMN_CLASSES: Record<number, string> = {
  1: 'lg:grid-cols-1',
  2: 'lg:grid-cols-2',
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
  5: 'lg:grid-cols-4 2xl:grid-cols-5',
};

const LAST_SPAN_CLASSES: Record<number, string> = {
  1: 'col-span-2 lg:col-span-1',
  3: 'col-span-2 lg:col-span-1',
  5: 'col-span-2 lg:col-span-4 2xl:col-span-1',
};

const WARNS_FROM = 0.75;

const ALARMS_FROM = 0.9;

/**
 * The figures that stay on screen whatever else is being read, each a small card with what it
 * measures and, beside the figure, a line of its recent readings or, where there are none, a bar
 * for how full it is.
 *
 * @param stats - The figures to show, in the order they should read.
 */
const StatStrip = ({ stats }: StatStripProps) => (
  <div className={`grid grid-cols-2 gap-3 ${COLUMN_CLASSES[stats.length] ?? 'lg:grid-cols-4'}`}>
    {stats.map((stat, index) => (
      <Card
        key={stat.label}
        title={stat.label}
        compact
        padding="none"
        className={
          index === stats.length - 1
            ? `min-w-0 ${LAST_SPAN_CLASSES[stats.length] ?? ''}`
            : 'min-w-0'
        }
        {...(stat.info === undefined
          ? {}
          : {
              actions: (
                <PanelCardInfo
                  label={say('screens.adminArea.statStrip.aboutLabel', { label: stat.label })}
                  detail={stat.info}
                  isList
                />
              ),
            })}
      >
        <div className="flex min-w-0 items-center gap-4 px-3 py-2.5">
          <div className="flex min-w-0 flex-[1_0_auto] flex-col">
            <span className="truncate text-lg leading-6 font-semibold tracking-tight text-text tabular-nums">
              {stat.value}
            </span>
            {stat.detail === undefined ? null : (
              <span className="w-0 min-w-full truncate text-[11px] leading-4 text-muted">
                {stat.detail}
              </span>
            )}
          </div>
          {stat.trend === undefined || stat.trend.length < 2 ? null : (
            <div className="relative ms-auto h-9 w-20 min-w-10 shrink sm:w-24">
              <Sparkline
                label={say('screens.adminArea.statStrip.recentLabel', { label: stat.label })}
                points={stat.trend}
                max={stat.trendMax}
                tone={stat.tone}
                className="absolute inset-0 size-full"
              />
              {stat.secondTrend === undefined || stat.secondTrend.length < 2 ? null : (
                <div aria-hidden="true" className="absolute inset-0">
                  <Sparkline
                    label={say('screens.adminArea.statStrip.recentLabel', { label: stat.label })}
                    points={stat.secondTrend}
                    max={stat.trendMax}
                    tone={stat.secondTone}
                    className="size-full"
                  />
                </div>
              )}
            </div>
          )}
          {(stat.trend !== undefined && stat.trend.length >= 2) ||
          stat.fraction === undefined ? null : (
            <Progress
              label={stat.label}
              value={Math.round(stat.fraction * 100)}
              thin
              tone={
                stat.fraction >= ALARMS_FROM
                  ? 'error'
                  : stat.fraction >= WARNS_FROM
                    ? 'warning'
                    : 'primary'
              }
              className="ms-auto w-[55%] max-w-48 shrink-0"
            />
          )}
        </div>
      </Card>
    ))}
  </div>
);

StatStrip.displayName = 'StatStrip';

export { StatStrip };
