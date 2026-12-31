import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import type { SettingMenuProps } from "@ValenceScreens/components/AdminArea/components/SettingMenu/SettingMenu.types";

/**
 * The menu a setting row answers with: the chosen option in a field that opens the rest, at the
 * width every menu in a settings card shares.
 *
 * @param label - What the setting is.
 * @param value - The option chosen.
 * @param options - Every option.
 * @param onSelect - Told the option chosen.
 * @param fallback - What to show where the value is none of the options.
 */
const SettingMenu = ({ label, value, options, onSelect, fallback }: SettingMenuProps) => (
  <Select
    aria-label={label}
    size="sm"
    value={options.some((option) => option.id === value) ? value : null}
    placeholder={fallback ?? value}
    onValueChange={(next) => {
      if (next !== null) {
        onSelect(next);
      }
    }}
    className="w-44 max-w-full"
  >
    {options.map((option) => (
      <SelectItem key={option.id} value={option.id}>
        {option.label}
      </SelectItem>
    ))}
  </Select>
);

SettingMenu.displayName = "SettingMenu";

export { SettingMenu };
