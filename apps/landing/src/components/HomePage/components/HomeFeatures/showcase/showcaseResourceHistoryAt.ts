const GB = 1_000_000_000;

const HALF_HOUR = 1_800_000;

const WATCHING_BY_DAY = [0.9, 0.35, 0.7, 0.2, 1, 0.55, 0.8];

/**
 * What the landing's still server's machine did over the last week, a reading every half hour.
 *
 * @param nowMs - The moment the history is read.
 * @returns The readings, oldest first.
 */
const showcaseResourceHistoryAt = (nowMs: number) => ({
  records: Array.from({ length: 336 }, (_, at) => {
    const hour = (at / 2) % 24;
    const watching = WATCHING_BY_DAY[Math.floor(at / 48) % WATCHING_BY_DAY.length] ?? 0;
    const evening = hour >= 17 && hour <= 24 ? watching * Math.sin(((hour - 17) / 7) * Math.PI) : 0;
    const scan = hour === 3 ? 1 : 0;
    const jitter = ((at * 37) % 11) / 10;

    return {
      id: `sample-${at.toString()}`,
      atMs: Math.round(nowMs - (336 - at) * HALF_HOUR),
      systemCpuPercent: 3 + jitter * 2 + evening * 9 + scan * 22,
      loadAverage: 0.3 + jitter * 0.2 + evening * 0.8 + scan * 2.1,
      systemMemoryUsedBytes: (15.6 + evening * 1.2 + scan * 2) * GB,
      systemMemoryTotalBytes: 64 * GB,
      cpuCount: 12,
      gpuPercent: evening * 6 + jitter,
      networkReceivedBytesPerSecond: 15_000 + jitter * 10_000 + scan * 400_000,
      networkSentBytesPerSecond: 40_000 + evening * 2_400_000,
      streamedBytesPerSecond: evening * 2_200_000,
      mediaUsedBytes: 10_900 * GB,
      mediaTotalBytes: 16_000 * GB,
    };
  }),
});

export { showcaseResourceHistoryAt };
