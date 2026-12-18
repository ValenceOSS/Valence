import type { ReactNode } from 'react';

type TickRailSection = { id: string; title: string; detail?: ReactNode | undefined };

type TickRailProps = {
  label: string;
  sections: readonly TickRailSection[];
  current: string;
  onSelect: (id: string) => void;
  className?: string | undefined;
};

export type { TickRailProps, TickRailSection };
