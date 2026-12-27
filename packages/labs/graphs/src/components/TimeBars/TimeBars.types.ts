type TimeBarsSeries = {
  key: string;
  label: string;
  colour: string;
};

type TimeBarsBar = {
  atMs: number;
  values: Readonly<Record<string, number>>;
};

type TimeBarsProps = {
  bars: readonly TimeBarsBar[];
  series: readonly TimeBarsSeries[];
  bucketMs: number;
  label: string;
  empty: string;
  pickHint?: string | undefined;
  compact?: boolean | undefined;
  legend?: boolean | undefined;
  formatTick: (atMs: number) => string;
  everyTick?: boolean | undefined;
  formatSpan?: ((fromMs: number, untilMs: number) => string) | undefined;
  onPickRange?: ((fromMs: number, untilMs: number) => void) | undefined;
  className?: string | undefined;
};

export type { TimeBarsBar, TimeBarsProps, TimeBarsSeries };
