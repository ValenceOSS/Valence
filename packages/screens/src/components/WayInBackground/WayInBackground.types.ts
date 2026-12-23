import type { MoodLight } from '@ValenceUI/MoodBackground.types';

type WayInLook = 'title' | 'spotlight';

type WayInBackgroundProps = {
  splashscreen?: string | null;
  lights?: MoodLight[];
  look?: WayInLook;
};

export type { WayInBackgroundProps, WayInLook };
