import type { MoodLight } from '@ValenceLabs/core/components/MoodBackground/MoodBackground.types';

type WayInLook = 'title' | 'spotlight';

type WayInBackgroundProps = {
  splashscreen?: string | null;
  lights?: MoodLight[];
  look?: WayInLook;
  isAlwaysDark?: boolean;
};

export type { WayInBackgroundProps, WayInLook };
