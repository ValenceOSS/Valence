import type { ReactNode } from 'react';
import type { AnimatedRef } from 'react-native-reanimated';
import type { AFlight } from '@ValenceMobile/carrying/makeTheCarried.types';

type ACarriedCopyProps = {
  tag: string;
  flight: AFlight | null;
  landsOn: number | null;
  draws: () => ReactNode;
  to: AnimatedRef | null;
  adds: ((side: number) => ReactNode) | null;
  layer: AnimatedRef;
  isStill: boolean;
};

export type { ACarriedCopyProps };
