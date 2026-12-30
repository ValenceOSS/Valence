import type { MotionValue } from 'motion/react';
import type { ReactNode } from 'react';
import type { TabNavItem } from '@ValenceLabs/core/components/Tabs/Tabs.types';

type ShellBarProps = {
  brand: ReactNode;
  places: readonly TabNavItem[];
  section: string;
  onSelect: (place: string) => void;
  tools: ReactNode;
  solidity: MotionValue<number> | number;
};

export type { ShellBarProps };
