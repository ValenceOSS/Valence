import type { FilterGroup } from '@ValenceLabs/core/components/FilterMenu/FilterMenu.types';

/**
 * The filters that are on, each named with its group.
 *
 * @param groups - The filters, in their groups.
 * @param selected - Which are on.
 * @returns Each one that is on, with what it says.
 */
const appliedFiltersOf = (groups: readonly FilterGroup[], selected: ReadonlySet<string>) =>
  groups.flatMap((group) =>
    group.options
      .filter((option) => selected.has(option.id))
      .map((option) => ({ id: option.id, said: `${group.name}: ${option.label}` })),
  );

export { appliedFiltersOf };
