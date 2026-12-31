import { Filter } from "@keyline-icons/react";
import { Fragment } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownCheckboxItem } from "@ValenceLabs/core/components/DropdownCheckboxItem/DropdownCheckboxItem";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { Separator } from "@ValenceLabs/core/components/Separator/Separator";
import { chooseFilter } from "@ValenceLabs/core/components/FilterMenu/chooseFilter";
import type { FilterMenuProps } from "@ValenceLabs/core/components/FilterMenu/FilterMenu.types";

/**
 * A button that opens a menu of filters in named groups, each ticked or unticked as it is pressed
 * while the menu stays open, a group that takes one keeping only one; it shows how many are on and
 * looks pressed while any is, and the menu ends in a way to clear them all.
 *
 * @param label - What the menu narrows, read out with the button.
 * @param groups - The filters, in their groups.
 * @param selected - Which are on.
 * @param onChange - Told which are on now.
 * @param filtersLabel - The word on the button, where it shows words.
 * @param clearLabel - What clearing them all is called.
 * @param countLabel - How many are on, read out.
 * @param showsWords - Whether the button says what it is rather than only showing its mark.
 * @param size - How big the button is.
 * @param variant - How the button looks, ghost unless it sits in a group of another look.
 * @param shape - Whether the button is rounded or a pill, to match what it sits beside.
 */
const FilterMenu = ({
  label,
  groups,
  selected,
  onChange,
  filtersLabel = "Filters",
  clearLabel = "Clear filters",
  countLabel = (count) => `${count.toString()} on`,
  showsWords = false,
  size = "sm",
  variant = "ghost",
  shape,
}: FilterMenuProps) => (
  <Button
    variant={variant}
    shape={shape}
    size={size}
    icon={Filter}
    label={label}
    pressed={selected.size > 0}
    count={selected.size}
    countLabel={countLabel(selected.size)}
    {...(showsWords
      ? {
          "aria-label": [label, selected.size > 0 ? countLabel(selected.size) : null]
            .filter((part) => part !== null)
            .join(", "),
        }
      : {})}
  >
    {showsWords ? filtersLabel : null}
    <ButtonMenu align="end" maxHeight={520}>
      {groups.map((group, at) => (
        <Fragment key={group.name}>
          {at === 0 ? null : <Separator inset="menu" />}
          <DropdownGroup label={group.name}>
            {group.options.map((option) => (
              <DropdownCheckboxItem
                key={option.id}
                checked={selected.has(option.id)}
                onCheckedChange={(isChosen: boolean) => {
                  onChange(chooseFilter(selected, group, option.id, isChosen));
                }}
              >
                {option.label}
              </DropdownCheckboxItem>
            ))}
          </DropdownGroup>
        </Fragment>
      ))}
      {selected.size === 0 ? null : (
        <>
          <Separator inset="menu" />
          <DropdownItem
            onClick={() => {
              onChange(new Set());
            }}
          >
            {clearLabel}
          </DropdownItem>
        </>
      )}
    </ButtonMenu>
  </Button>
);
FilterMenu.displayName = "FilterMenu";

export { FilterMenu };
