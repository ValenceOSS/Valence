import type { Monitor } from '@ValenceClient/admin/fetchAdmin';

const GB = 1_000_000_000;

/**
 * What the landing's still server says its machine is doing at a moment, wandering a little from one
 * reading to the next as a busy server's does.
 *
 * @param atMs - The moment.
 * @returns The reading.
 */
const showcaseMonitorAt = (atMs: number): Monitor => {
  const sway = Math.sin(atMs / 7000);

  return {
    resources: {
      atMs,
      systemCpuPercent: 4 + sway * 1.5,
      systemMemoryUsedBytes: (16.2 + sway * 0.1) * GB,
      systemMemoryTotalBytes: 64 * GB,
      cpuCount: 12,
      cpuPercents: [6, 3, 5, 2, 8, 4, 3, 2, 5, 3, 4, 2].map((one) => one + sway),
      cpuSpeedsMhz: [],
      serviceCpuPercent: 2 + sway,
      serviceMemoryBytes: 0.9 * GB,
      children: [],
      artefacts: null,
      deploymentMemory: null,
      deploymentCpuPercent: null,
      apiMemoryBytes: null,
      apiCpuPercent: null,
      requestsMemoryBytes: null,
      requestsCpuPercent: null,
      loadAverage: 0.4 + sway * 0.1,
      disks: [
        {
          mountPoint: '/media',
          device: '/dev/sda1',
          totalBytes: 16_000 * GB,
          availableBytes: 5_100 * GB,
        },
      ],
      drives: [
        {
          name: 'Media',
          readBytesPerSecond: (1.1 + sway * 0.2) * 1_000_000,
          writtenBytesPerSecond: 40_000,
          usedBytes: 10_900 * GB,
          filesystemBytes: 16_000 * GB,
        },
      ],
      network: {
        receivedBytesPerSecond: 19_000 + sway * 4000,
        sentBytesPerSecond: 1_100_000 + sway * 150_000,
      },
      streamedBytesPerSecond: 980_000 + sway * 120_000,
      graphics: {
        name: 'Intel UHD Graphics 770',
        encoderPercent: 0,
        devicePercent: 1 + Math.max(0, sway),
        measured: 'wholeMachine',
        engines: null,
      },
      graphicsNotes: [],
    },
    cache: null,
    queue: { concurrency: 4, paused: false, queued: 0, running: 0, jobs: [] },
    sessions: 1,
    logs: [],
  };
};

export { showcaseMonitorAt };
