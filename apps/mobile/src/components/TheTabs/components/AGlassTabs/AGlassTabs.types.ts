import type { ReactNode } from 'react';
import type { ATab } from '@ValenceMobile/components/TheTabs/TheTabs.types';

type AGlassTabsProps = {
  tabs: readonly ATab[];
  value: string;
  onSelect: (id: string) => void;
  onMeasure: (height: number) => void;
  children: ReactNode;
};

export type { AGlassTabsProps };
