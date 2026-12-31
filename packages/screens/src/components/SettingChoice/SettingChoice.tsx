import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import type { SettingChoiceProps } from "@ValenceScreens/components/SettingChoice/SettingChoice.types";

/**
 * A choice set at the end of a setting's row, as wide as a short answer rather than the whole
 * dialog, showing what is chosen and opening the rest beneath it.
 *
 * @param label - What is being chosen, read out and heading the list.
 * @param options - What can be chosen.
 * @param selectedId - What is chosen now.
 * @param onSelect - Told what was chosen.
 * @param isFull - Whether it fills the width it is given, for a choice under its own label rather
 *   than at the end of a row.
 */
const SettingChoice = ({
  label,
  options,
  selectedId,
  onSelect,
  isFull = false,
}: SettingChoiceProps) => (
  <Select
    aria-label={label}
    value={selectedId}
    onValueChange={(next) => {
      if (next !== null) {
        onSelect(next);
      }
    }}
    className={isFull ? "w-full" : "w-56 max-w-full"}
  >
    {options.map((option) => (
      <SelectItem
        key={option.id}
        value={option.id}
        {...(option.detail === undefined ? {} : { detail: option.detail })}
      >
        {option.label}
      </SelectItem>
    ))}
  </Select>
);

SettingChoice.displayName = "SettingChoice";

export { SettingChoice };
