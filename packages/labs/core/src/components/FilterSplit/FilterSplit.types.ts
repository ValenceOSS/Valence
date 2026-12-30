import type {
  FilterGroup,
  FilterOption,
} from '@ValenceLabs/core/components/FilterMenu/FilterMenu.types';

type FilterScope = {
  label: string;
  options: readonly FilterOption[];
  value: string;
  onChange: (id: string) => void;
};

type FilterSplitProps = {
  label: string;
  groups: readonly FilterGroup[];
  selected: ReadonlySet<string>;
  onChange: (next: ReadonlySet<string>) => void;
  scope?: FilterScope | undefined;
  countLabel?: ((count: number) => string) | undefined;
  size?: 'sm' | 'md' | undefined;
  className?: string | undefined;
};

export type { FilterScope, FilterSplitProps };
