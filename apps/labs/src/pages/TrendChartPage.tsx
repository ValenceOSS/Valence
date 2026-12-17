import { useMemo, useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { ChartFigures } from '@ValenceLabs/graphs/components/ChartFigures/ChartFigures';
import { ChartTipHeading } from '@ValenceLabs/graphs/components/ChartTipHeading/ChartTipHeading';
import { ChartTipNote } from '@ValenceLabs/graphs/components/ChartTipNote/ChartTipNote';
import { ChartTipRow } from '@ValenceLabs/graphs/components/ChartTipRow/ChartTipRow';
import type { ChosenSpan } from '@ValenceLabs/graphs/components/Chart/Chart.types';
import { SpanPicker } from '@ValenceLabs/graphs/components/SpanPicker/SpanPicker';
import { TrendChart } from '@ValenceLabs/graphs/components/TrendChart/TrendChart';

const COLOURS = {
  processor: 'var(--color-accent)',
  load: 'var(--color-highlight)',
  memory: 'var(--color-success)',
  graphics: 'var(--color-busy)',
  inbound: 'var(--color-inbound)',
  outbound: 'var(--color-outbound)',
} as const;
const READINGS = 336;
const STEP = 30 * 60 * 1000;
const STARTS = new Date(2026, 11, 10, 15, 0).getTime();
const WHEN = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
const GRID = [0, 25, 50, 75, 100] as const;
const CORES = 8;
const MEMORY = 64;

/** A steady run of made-up numbers from a seed, so the lab's readings are the same on every visit. */
const seeded = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
};

/** Whether a reading falls in one of the lab's busy stretches, when a transcode or a scan pushed the server hard. */
const busy = (i: number, from: number, to: number) => i >= from && i <= to;

/** A week of made-up server readings every half hour: processor, load, memory, graphics and network, with a few busy stretches. */
const weekOfReadings = () => {
  const r = seeded(7);
  return Array.from({ length: READINGS }, (_, i) => {
    const spike = r() > 0.94 ? 20 + r() * 40 : 0;
    const transcode = busy(i, 128, 140) ? 55 + r() * 40 : 0;
    const scan = busy(i, 196, 214) ? 70 + r() * 20 : 0;
    const processor = Math.min(100, 2 + r() * 5 + spike + transcode * 0.4);
    const load = Math.min(
      CORES * 1.25,
      (processor / 100) * CORES * (0.8 + r() * 0.6) + (transcode > 0 ? CORES : 0),
    );
    const memory =
      (i < 180 ? 6 + r() * 2 : 18 + r() * 6 + (i > 230 ? 3 : 0)) + (transcode > 0 ? 8 : 0);
    const graphics =
      busy(i, 300, 304) || busy(i, 312, 318)
        ? 85 + r() * 5
        : Math.max(0, transcode, scan, spike > 30 ? spike : 0) * (r() > 0.3 ? 1 : 0.4);
    const inbound = r() * 3 + (r() > 0.93 ? 20 + r() * 25 : 0) + (scan > 0 ? scan * 0.9 : 0);
    const outbound =
      r() * 2 + (transcode > 0 ? 30 + r() * 40 : 0) + (r() > 0.95 ? 15 + r() * 25 : 0);
    return { at: STARTS + i * STEP, processor, load, memory, graphics, inbound, outbound };
  });
};

const round = (v: number) => `${Math.round(v)}%`;

type Reading = ReturnType<typeof weekOfReadings>[number];

/** Softens a week of readings by averaging each with its neighbours, as the app's readings are averaged into buckets before they're drawn. */
const softened = (week: readonly Reading[]): Reading[] =>
  week.map((reading, i) => {
    const near = week.slice(Math.max(0, i - 1), i + 2);
    const mean = (key: Exclude<keyof Reading, 'at'>) =>
      near.reduce((sum, r) => sum + r[key], 0) / near.length;
    return {
      at: reading.at,
      processor: mean('processor'),
      load: mean('load'),
      memory: mean('memory'),
      graphics: mean('graphics'),
      inbound: mean('inbound'),
      outbound: mean('outbound'),
    };
  });

/** The server's load over a week, the way the admin overview shows it: its figures, every reading laid over the processor, and a strip for choosing which stretch is shown. */
const LoadChart = () => {
  const week = useMemo(() => softened(weekOfReadings()), []);
  const [span, setSpan] = useState<ChosenSpan>({ start: 0, end: week.length - 1 });
  const held = week.slice(span.start, span.end + 1);
  const processor = held.map((r) => r.processor);
  const latest = held.at(-1);
  const average = processor.reduce((sum, v) => sum + v, 0) / Math.max(processor.length, 1);
  const networkPeak = Math.max(1, ...held.flatMap((r) => [r.inbound, r.outbound]));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <ChartFigures
        figures={[
          { label: 'Latest', value: latest === undefined ? '—' : round(latest.processor) },
          { label: 'Average', value: round(average) },
          { label: 'Peak', value: round(Math.max(0, ...processor)), align: 'center' },
          {
            label: 'Load average',
            value: latest === undefined ? '—' : latest.load.toFixed(2),
            align: 'end',
          },
          {
            label: 'Memory',
            value: latest === undefined ? '—' : `${Math.round((latest.memory / 100) * MEMORY)} GB`,
            align: 'end',
          },
        ]}
      />
      <TrendChart
        label="Processor use over the week"
        values={processor}
        ceiling={100}
        gridLines={GRID}
        tickOf={(v) => `${v}%`}
        height={170}
        lines={[
          { values: held.map((r) => Math.min(100, (r.load / CORES) * 100)), colour: COLOURS.load },
          { values: held.map((r) => r.memory), colour: COLOURS.memory },
          { values: held.map((r) => r.graphics), colour: COLOURS.graphics },
          { values: held.map((r) => (r.inbound / networkPeak) * 100), colour: COLOURS.inbound },
          { values: held.map((r) => (r.outbound / networkPeak) * 100), colour: COLOURS.outbound },
        ]}
        tipOf={(i) => {
          const r = held[i];
          return r === undefined ? null : (
            <>
              <ChartTipHeading>{WHEN.format(r.at)}</ChartTipHeading>
              <ChartTipRow label="Processor" colour={COLOURS.processor}>
                {round(r.processor)}
              </ChartTipRow>
              <ChartTipRow
                label="Load average"
                colour={COLOURS.load}
              >{`${r.load.toFixed(2)} · ${round(Math.min(100, (r.load / CORES) * 100))}`}</ChartTipRow>
              <ChartTipRow
                label="Memory"
                colour={COLOURS.memory}
              >{`${Math.round((r.memory / 100) * MEMORY)} of ${MEMORY} GB`}</ChartTipRow>
              <ChartTipRow label="Graphics" colour={COLOURS.graphics}>
                {round(r.graphics)}
              </ChartTipRow>
              <ChartTipRow
                label="Network in"
                colour={COLOURS.inbound}
              >{`${r.inbound.toFixed(1)} MB/s`}</ChartTipRow>
              <ChartTipRow
                label="Network out"
                colour={COLOURS.outbound}
              >{`${r.outbound.toFixed(1)} MB/s`}</ChartTipRow>
              <ChartTipNote>{`Network is drawn against its peak, ${networkPeak.toFixed(1)} MB/s.`}</ChartTipNote>
            </>
          );
        }}
      />
      <SpanPicker
        label="Which part of the week is shown"
        values={week.map((r) => r.processor)}
        ceiling={100}
        span={span}
        onSpanChange={setSpan}
        tickOf={(i) => WHEN.format(week[i]?.at ?? STARTS)}
      />
    </div>
  );
};
LoadChart.displayName = 'LoadChart';

const SINGLE = [
  4,
  6,
  5,
  9,
  7,
  12,
  30,
  52,
  41,
  18,
  10,
  8,
  7,
  11,
  9,
  6,
  null,
  null,
  5,
  7,
  6,
  8,
  14,
  9,
];

const TrendChartPage = () => (
  <Section
    title="TrendChart"
    note="TrendChart is drawn with visx. It lays several readings over the same stretch of time: one main line with the strongest fill, the others over it each in its own colour, on dashed rows with their values down the end. Move along it and every line gets a dot, and a tip panel beside the guide tells each reading at that moment. A gap where nothing was measured breaks the line. ChartFigures sets the few figures it's read by above it, and SpanPicker below picks which stretch of a long series it shows: drag the window, stretch it by either edge, click the strip to move it there, or use the arrow keys."
  >
    <Demo title="Server load over a week" wide>
      <Card look="shell">
        <LoadChart />
      </Card>
    </Demo>
    <Demo title="One reading, with a gap" wide>
      <Card title="Processor, last minute" look="shell">
        <TrendChart
          label="Processor use over the last minute"
          values={SINGLE}
          ceiling={100}
          gridLines={GRID}
          tickOf={(v) => `${v}%`}
          height={200}
          tipOf={(i) => (
            <ChartTipRow label="Processor" colour={COLOURS.processor}>
              {SINGLE[i] === null || SINGLE[i] === undefined ? 'Not measured' : round(SINGLE[i])}
            </ChartTipRow>
          )}
        />
      </Card>
    </Demo>
  </Section>
);
TrendChartPage.displayName = 'TrendChartPage';

export { TrendChartPage };
