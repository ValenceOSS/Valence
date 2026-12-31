import { useMeasuredHeight } from "@ValenceScreens/layout/useMeasuredHeight";
import { useDeferredValue, useMemo, useState } from "react";
import { FormattedNumber } from "@ValenceLabs/core/components/FormattedNumber/FormattedNumber";
import { TrendChart } from "@ValenceLabs/graphs/components/TrendChart/TrendChart";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { describeReadingTime } from "@ValenceClient/admin/describeReadingTime";
import { sinceMsForRange } from "@ValenceContracts/schemas/ResourceSample";
import { SpanPicker } from "@ValenceLabs/graphs/components/SpanPicker/SpanPicker";
import type { ChosenSpan } from "@ValenceLabs/graphs/components/Chart/Chart.types";
import { LoadFigure } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/LoadChart/components/LoadFigure/LoadFigure";
import { ListFact } from "@ValenceLabs/core/components/ListFact/ListFact";
import { ListHeading } from "@ValenceLabs/core/components/ListHeading/ListHeading";
import { ListNote } from "@ValenceLabs/core/components/ListNote/ListNote";
import { shareOfPeak } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/LoadChart/shareOfPeak";
import { rateOf } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/LoadChart/rateOf";
import { bucketReadings } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/LoadChart/bucketReadings";
import { LOAD_COLOURS } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/LoadChart/LOAD_COLOURS";
import type { LoadChartProps } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/LoadChart/LoadChart.types";
import { t } from "@ValenceI18n/t";

const GRID_LINES = [0, 25, 50, 75, 100] as const;

const MOST_DRAWN = 120;

const MOST_DRAWN_ACROSS_THE_WEEK = 600;

const MOST_ON_THE_CHART = 240;

/**
 * How hard the server has been working over the range chosen: where the processor stands now (or
 * last stood), its average and its peak, the load and the memory beside them, and the processor
 * drawn over time against quarter lines, with every reading under the pointer saying when it was
 * taken and what the machine was doing then. The key to its lines is in that tooltip, each line drawn
 * in its own colour beside its figure, and the load as a share of the cores the line is drawn at; a
 * list of the lines stays for anybody who cannot see the chart. The network has no ceiling to be a
 * share of, so its two lines are drawn against the busiest moment shown, which the tooltip names.
 *
 * Past the last minute, the whole week kept is drawn small beneath the chart, with a window over
 * the part shown. Choosing a range moves the window to the end of the week and the lines move with
 * it rather than being drawn again; the window can then be dragged anywhere in the week, or pulled
 * wider or narrower at either end, and the figures above follow whatever it holds.
 *
 * The week is grouped into readings once, not on every move of the window, and the chart draws no
 * more points than it has room to show; the figures are still worked out from every reading the
 * window holds, so a peak is never averaged away. While the window is dragged it moves at once and
 * the chart follows a moment behind, rather than the drag waiting on every redraw.
 *
 * @param readings - The last minute's readings, or the whole week's, oldest first.
 * @param range - The range chosen, which decides where the window starts and how precisely each
 *   reading is timed.
 */
const LoadChart = ({ readings, range }: LoadChartProps) => {
  const isLive = range === "minute";
  const { ref: chartBox, height: chartHeight } = useMeasuredHeight();
  const drawn = useMemo(
    () => bucketReadings(readings, isLive ? MOST_DRAWN : MOST_DRAWN_ACROSS_THE_WEEK),
    [readings, isLive],
  );
  const weekValues = useMemo(() => drawn.map((reading) => reading.systemCpuPercent), [drawn]);
  const [shownRange, setShownRange] = useState(range);
  const [moved, setMoved] = useState<ChosenSpan | null>(null);

  if (range !== shownRange) {
    setShownRange(range);
    setMoved(null);
  }

  const last = Math.max(drawn.length - 1, 0);
  const startsAt = isLive ? 0 : sinceMsForRange(range, drawn.at(-1)?.atMs ?? 0);
  const span: ChosenSpan =
    moved === null
      ? {
          start: Math.max(
            0,
            drawn.findIndex((reading) => reading.atMs >= startsAt),
          ),
          end: last,
        }
      : { start: Math.min(moved.start, last), end: Math.min(moved.end, last) };
  const shownStart = useDeferredValue(span.start);
  const shownEnd = useDeferredValue(span.end);
  const held = useMemo(
    () => (isLive ? drawn : drawn.slice(shownStart, shownEnd + 1)),
    [drawn, isLive, shownStart, shownEnd],
  );
  const values = held.map((reading) => reading.systemCpuPercent);
  const onChart = useMemo(() => bucketReadings(held, MOST_ON_THE_CHART), [held]);
  const networkPeak = useMemo(
    () =>
      Math.max(
        0,
        ...onChart.flatMap((reading) =>
          [reading.networkReceivedBytesPerSecond, reading.networkSentBytesPerSecond].flatMap(
            (rate) => (rate === undefined || rate === null ? [] : [rate]),
          ),
        ),
      ),
    [onChart],
  );
  const chart = useMemo(
    () => ({
      values: onChart.map((reading) => reading.systemCpuPercent),
      lines: [
        {
          values: onChart.map((reading) =>
            reading.cpuCount === 0
              ? 0
              : Math.min(100, (reading.loadAverage / reading.cpuCount) * 100),
          ),
          colour: LOAD_COLOURS.load,
        },
        {
          values: onChart.map((reading) =>
            reading.systemMemoryTotalBytes === 0
              ? 0
              : (reading.systemMemoryUsedBytes / reading.systemMemoryTotalBytes) * 100,
          ),
          colour: LOAD_COLOURS.memory,
        },
        {
          values: onChart.map((reading) => reading.gpuPercent ?? null),
          colour: LOAD_COLOURS.graphics,
        },
        {
          values: onChart.map((reading) =>
            shareOfPeak(reading.networkReceivedBytesPerSecond, networkPeak),
          ),
          colour: LOAD_COLOURS.inbound,
        },
        {
          values: onChart.map((reading) =>
            shareOfPeak(reading.networkSentBytesPerSecond, networkPeak),
          ),
          colour: LOAD_COLOURS.outbound,
        },
      ],
    }),
    [onChart, networkPeak],
  );
  const latest = held.at(-1) ?? null;
  const peak = Math.max(0, ...values);
  const average =
    values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;

  return (
    <div className="flex h-full flex-1 flex-col gap-4">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-5">
        <LoadFigure
          label={
            range === "minute"
              ? t("screens.adminArea.overviewPanel.loadFigures.now")
              : t("screens.adminArea.overviewPanel.loadFigures.latest")
          }
        >
          {latest === null ? (
            "—"
          ) : (
            <FormattedNumber value={Math.round(latest.systemCpuPercent)} suffix="%" />
          )}
        </LoadFigure>

        <LoadFigure label={t("screens.adminArea.overviewPanel.loadFigures.average")}>
          {latest === null ? "—" : <FormattedNumber value={Math.round(average)} suffix="%" />}
        </LoadFigure>

        <LoadFigure label={t("common.peak")} align="center">
          {latest === null ? "—" : <FormattedNumber value={Math.round(peak)} suffix="%" />}
        </LoadFigure>

        <LoadFigure
          label={t("screens.adminArea.overviewPanel.loadFigures.loadAverage")}
          align="end"
        >
          {latest === null ? (
            "—"
          ) : (
            <FormattedNumber
              value={latest.loadAverage}
              format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
            />
          )}
        </LoadFigure>

        <LoadFigure label={t("screens.adminArea.memory")} align="end">
          {latest === null ? "—" : formatBytes(latest.systemMemoryUsedBytes)}
        </LoadFigure>
      </dl>

      <div ref={chartBox} className="min-h-[150px] flex-1 basis-0">
        <TrendChart
          values={chart.values}
          lines={chart.lines}
          ceiling={100}
          height={chartHeight ?? 220}
          gridLines={GRID_LINES}
          tickOf={(value) => `${value.toString()}%`}
          label={
            range === "minute"
              ? t("screens.adminArea.overviewPanel.processorUseOverTheLastMinute")
              : t("screens.adminArea.overviewPanel.processorUseOverTheLastLoadRange", {
                  loadRange: range,
                })
          }
          tipOf={(index) => {
            const reading = onChart[index];

            return reading === undefined ? null : (
              <>
                <ListHeading>
                  {describeReadingTime(reading.atMs, isLive ? "minute" : "7d")}
                </ListHeading>
                <ListFact label={t("screens.adminArea.processor")} swatch="var(--color-accent)">
                  {`${Math.round(reading.systemCpuPercent).toString()}%`}
                </ListFact>
                <ListFact
                  label={t("screens.adminArea.overviewPanel.loadFigures.loadAverage")}
                  swatch="var(--color-highlight)"
                >
                  {t("screens.adminArea.overviewPanel.loadOfTheCores", {
                    load: reading.loadAverage.toFixed(2),
                    share: `${Math.round(reading.cpuCount === 0 ? 0 : Math.min(100, (reading.loadAverage / reading.cpuCount) * 100)).toString()}%`,
                  })}
                </ListFact>
                <ListFact label={t("screens.adminArea.memory")} swatch="var(--color-success)">
                  {t("screens.adminArea.overviewPanel.memoryUsedOfTotal", {
                    used: formatBytes(reading.systemMemoryUsedBytes),
                    total: formatBytes(reading.systemMemoryTotalBytes),
                  })}
                </ListFact>
                {reading.gpuPercent === undefined || reading.gpuPercent === null ? null : (
                  <ListFact label={t("screens.adminArea.graphics")} swatch="var(--color-busy)">
                    {`${Math.round(reading.gpuPercent).toString()}%`}
                  </ListFact>
                )}
                <ListFact
                  label={t("screens.adminArea.overviewPanel.networkIn")}
                  swatch="var(--color-inbound)"
                >
                  {rateOf(reading.networkReceivedBytesPerSecond)}
                </ListFact>
                <ListFact
                  label={t("screens.adminArea.overviewPanel.networkOut")}
                  swatch="var(--color-outbound)"
                >
                  {rateOf(reading.networkSentBytesPerSecond)}
                </ListFact>
                <ListFact label={t("screens.adminArea.networkFigure.streamingToViewers")}>
                  {rateOf(reading.streamedBytesPerSecond)}
                </ListFact>
                {networkPeak === 0 ? null : (
                  <ListNote>
                    {t("screens.adminArea.overviewPanel.networkDrawnAgainstItsPeak", {
                      peak: rateOf(networkPeak),
                    })}
                  </ListNote>
                )}
              </>
            );
          }}
        />
      </div>

      <ul className="sr-only">
        {[
          t("screens.adminArea.processor"),
          t("screens.adminArea.overviewPanel.loadFigures.loadAverage"),
          t("screens.adminArea.memory"),
          t("screens.adminArea.graphics"),
          t("screens.adminArea.overviewPanel.networkIn"),
          t("screens.adminArea.overviewPanel.networkOut"),
        ].map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>

      {isLive || drawn.length < 2 ? null : (
        <SpanPicker
          values={weekValues}
          ceiling={100}
          span={span}
          onSpanChange={(next) => {
            setMoved(next);
          }}
          label={t("screens.adminArea.overviewPanel.whichPartOfTheWeekIsShown")}
          tickOf={(index) => {
            const reading = drawn[index];

            return reading === undefined ? "" : describeReadingTime(reading.atMs, "7d");
          }}
        />
      )}
    </div>
  );
};

LoadChart.displayName = "LoadChart";

export { LoadChart };
