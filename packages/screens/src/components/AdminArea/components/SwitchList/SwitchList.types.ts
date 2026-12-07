import type { ReactNode } from 'react';

type SwitchListItem = {
  id: string;
  name: string;
  detail?: string;
  face: ReactNode;
};

type SwitchListProps = {
  label: string;
  items: readonly SwitchListItem[];
  isOn: (id: string) => boolean;
  isLocked?: (id: string) => boolean;
  onToggle: (id: string) => void;
  endOf?: (id: string) => ReactNode;
};

export type { SwitchListItem, SwitchListProps };
