import type { LogHistogram } from '@ValenceContracts/schemas/Log';

const HOUR = 3_600_000;

/**
 * How many lines the landing's still server wrote in each hour of the last day.
 *
 * @param nowMs - The moment the log is read.
 * @returns The count in each hour, by level.
 */
const showcaseHistogramAt = (nowMs: number): LogHistogram => {
  const untilMs = Math.floor(nowMs / HOUR) * HOUR + HOUR;
  const fromMs = untilMs - 24 * HOUR;

  return {
    fromMs,
    untilMs,
    bucketMs: HOUR,
    buckets: Array.from({ length: 24 }, (_, at) => {
      const busy = Math.round(40 + 30 * Math.sin(at / 3.5) + (at % 5) * 6);

      return {
        atMs: fromMs + at * HOUR,
        debug: Math.round(busy / 2),
        info: busy,
        warn: at % 4 === 0 ? 3 : 1,
        error: at === 19 ? 2 : 0,
      };
    }),
  };
};

export { showcaseHistogramAt };
