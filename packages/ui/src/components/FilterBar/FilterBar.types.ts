import type { ReactNode } from 'react';
import type { FilterGroup } from '@ValenceUI/FilterMenu.types';
import type { MenuGroup } from '@ValenceUI/OptionMenu.types';

type FilterBarMenu = {
  label: string;
  trigger: ReactNode;
  groups: MenuGroup[];
};

type FilterBarProps = {
  label: string;
  groups: readonly FilterGroup[];
  selected: ReadonlySet<string>;
  onChange: (next: ReadonlySet<string>) => void;
  menus?: readonly FilterBarMenu[];
  className?: string;
};

export type { FilterBarMenu, FilterBarProps };
