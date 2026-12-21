import type { Happening } from '@ValenceLabs/screens/admin/Happening.types';
import type { Reading } from '@ValenceLabs/screens/admin/Reading.types';
import type { SetupStep } from '@ValenceLabs/screens/admin/SetupStep.types';

type AdminScreenProps = {
  name: string;
  version: string;
  href: string;
  streaming: number;
  scanning: string;
  titles: number;
  requests: number;
  done: readonly SetupStep[];
  readings: {
    processor: Reading;
    memory: Reading;
    graphics: Reading;
    storage: Reading;
    network: Reading & { up: string; streaming: string };
  };
  load: {
    average: string;
    peak: string;
    peakAt: string;
    streams: number;
    watched: string;
    trend: readonly number[];
  };
  disk: {
    path: string;
    total: number;
    parts: { films: number; shows: number; music: number; valence: number };
  };
  activity: readonly Happening[];
};

export type { AdminScreenProps };
