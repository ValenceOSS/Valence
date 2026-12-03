import type { ReactNode } from 'react';

type FilterOption = {
  id: string;
  label: string;
  icon?: ReactNode;
  detail?: ReactNode;
};

type FilterGroup = {
  name: string;
  options: readonly FilterOption[];
  isSingle?: boolean;
  any?: Omit<FilterOption, 'id' | 'label'>;
};

type FilterMenuProps = {
  label: string;
  groups: readonly FilterGroup[];
  selected: ReadonlySet<string>;
  hasLabel?: boolean;
  onChange: (next: ReadonlySet<string>) => void;
};

export type { FilterGroup, FilterMenuProps, FilterOption };
