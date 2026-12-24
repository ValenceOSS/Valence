import type { MotionValue } from 'motion/react';

type HeroDotsProps = {
  count: number;
  page: number;
  names: string[];
  label: string;
  onPageChange: (next: number) => void;
  turn?: MotionValue<number> | undefined;
};

export type { HeroDotsProps };
