import { X } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { appliedFiltersOf } from "@ValenceLabs/core/components/AppliedFilters/appliedFiltersOf";
import type { AppliedFiltersProps } from "@ValenceLabs/core/components/AppliedFilters/AppliedFilters.types";

/**
 * The filters that are on, each a pill that takes it off when pressed, followed by one that takes
 * them all off; nothing at all while none is on.
 *
 * @param groups - The filters, in their groups.
 * @param selected - Which are on.
 * @param onRemove - Told which one to take off.
 * @param onClear - Told to take them all off.
 * @param label - What the row is called, read out.
 * @param removeLabel - How taking one off is read out.
 * @param clearLabel - What taking them all off is called.
 */
const AppliedFilters = ({
  groups,
  selected,
  onRemove,
  onClear,
  label = "Applied filters",
  removeLabel = (said) => `Remove ${said}`,
  clearLabel = "Clear all",
}: AppliedFiltersProps) => {
  const applied = appliedFiltersOf(groups, selected);

  if (applied.length === 0) {
    return null;
  }

  return (
    <ul aria-label={label} className="flex list-none flex-wrap items-center gap-2">
      {applied.map((filter) => (
        <li key={filter.id}>
          <Button
            variant="secondary"
            size="xs"
            shape="pill"
            aria-label={removeLabel(filter.said)}
            tooltip={false}
            onClick={() => {
              onRemove(filter.id);
            }}
          >
            {filter.said}
            <X aria-hidden="true" />
          </Button>
        </li>
      ))}
      <li>
        <Button variant="ghost" size="xs" shape="pill" onClick={onClear}>
          {clearLabel}
        </Button>
      </li>
    </ul>
  );
};
AppliedFilters.displayName = "AppliedFilters";

export { AppliedFilters };
