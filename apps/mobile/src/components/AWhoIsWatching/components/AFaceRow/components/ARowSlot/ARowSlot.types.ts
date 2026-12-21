import type { ReactNode } from 'react';
import type { SharedValue } from 'react-native-reanimated';

type ARowSlotProps = {
  at: number;
  scrolled: SharedValue<number>;
  wide: number;
  side: number;
  children: ReactNode;
};

export type { ARowSlotProps };
