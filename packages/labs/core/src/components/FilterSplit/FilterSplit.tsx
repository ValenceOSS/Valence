import { ChevronDown } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownCheckboxItem } from "@ValenceLabs/core/components/DropdownCheckboxItem/DropdownCheckboxItem";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import { chooseFilter } from "@ValenceLabs/core/components/FilterMenu/chooseFilter";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { SegmentTrack } from "@ValenceLabs/core/components/SegmentTrack/SegmentTrack";
import type { FilterSplitProps } from "@ValenceLabs/core/components/FilterSplit/FilterSplit.types";

/** Filters laid out side by side in one track, a menu for each group of them (one choice only where a group takes one), after an optional first menu choosing what is being looked through. */
const FilterSplit = ({
  label,
  groups,
  selected,
  onChange,
  scope,
  countLabel = (count) => `${count} on`,
  size = "md",
  className,
}: FilterSplitProps) => (
  <SegmentTrack label={label} size={size} className={className}>
    {scope === undefined ? null : (
      <Button variant="ghost" size="xs" tooltip={false} aria-label={scope.label}>
        {scope.options.find((option) => option.id === scope.value)?.label ?? scope.label}
        <Icon of={ChevronDown} size={14} tone="muted" />
        <ButtonMenu align="start">
          <DropdownGroup label={scope.label}>
            <DropdownRadioGroup
              value={scope.value}
              onValueChange={(id: string) => {
                scope.onChange(id);
              }}
            >
              {scope.options.map((option) => (
                <DropdownRadioItem key={option.id} value={option.id} closeOnClick>
                  {option.label}
                </DropdownRadioItem>
              ))}
            </DropdownRadioGroup>
          </DropdownGroup>
        </ButtonMenu>
      </Button>
    )}
    {groups.map((group) => {
      const on = group.options.filter((option) => selected.has(option.id)).length;
      return (
        <Button
          key={group.name}
          variant="ghost"
          size="xs"
          tooltip={false}
          pressed={on > 0}
          count={on}
          countLabel={countLabel(on)}
        >
          {group.name}
          <Icon of={ChevronDown} size={14} tone="muted" />
          <ButtonMenu align="start" maxHeight={520}>
            <DropdownGroup label={group.name}>
              {group.isSingle === true ? (
                <DropdownRadioGroup
                  value={group.options.find((option) => selected.has(option.id))?.id ?? ""}
                  onValueChange={(id: string) => {
                    onChange(chooseFilter(selected, group, id, true));
                  }}
                >
                  {group.options.map((option) => (
                    <DropdownRadioItem key={option.id} value={option.id} closeOnClick>
                      {option.label}
                    </DropdownRadioItem>
                  ))}
                </DropdownRadioGroup>
              ) : (
                group.options.map((option) => (
                  <DropdownCheckboxItem
                    key={option.id}
                    checked={selected.has(option.id)}
                    onCheckedChange={(isChosen: boolean) => {
                      onChange(chooseFilter(selected, group, option.id, isChosen));
                    }}
                  >
                    {option.label}
                  </DropdownCheckboxItem>
                ))
              )}
            </DropdownGroup>
          </ButtonMenu>
        </Button>
      );
    })}
  </SegmentTrack>
);
FilterSplit.displayName = "FilterSplit";

export { FilterSplit };
