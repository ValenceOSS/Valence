import type { FilterGroup } from '@ValenceLabs/core/components/FilterMenu/FilterMenu.types';

type AppliedFiltersProps = {
  groups: readonly FilterGroup[];
  selected: ReadonlySet<string>;
  onRemove: (id: string) => void;
  onClear: () => void;
  label?: string | undefined;
  removeLabel?: ((said: string) => string) | undefined;
  clearLabel?: string | undefined;
};

export type { AppliedFiltersProps };
