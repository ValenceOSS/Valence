import type { FilterGroup } from "@ValenceLabs/core/components/FilterMenu/FilterMenu.types";

/**
 * The filters chosen once one is ticked or unticked, any other in a group that takes only one
 * dropping away as one of it is ticked.
 *
 * @param selected - What was chosen before.
 * @param group - The group the filter is in.
 * @param id - The filter.
 * @param isChosen - Whether it is now ticked.
 * @returns What is chosen now.
 */
const chooseFilter = (
  selected: ReadonlySet<string>,
  group: FilterGroup,
  id: string,
  isChosen: boolean,
): ReadonlySet<string> => {
  const next = new Set(selected);

  if (!isChosen) {
    next.delete(id);
    return next;
  }

  if (group.isSingle === true) {
    group.options.forEach((other) => {
      next.delete(other.id);
    });
  }

  next.add(id);
  return next;
};

export { chooseFilter };
