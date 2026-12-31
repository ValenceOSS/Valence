import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import type { ChoiceProps } from "@ValenceScreens/components/Choice/Choice.types";

/**
 * One decision in the form, as the platform's own menu. Written once here because the dialog asks
 * three questions of exactly the same shape, and three hand-built menus would drift apart.
 *
 * Every question is given the same width, so the menus of a stack of them line up. The answer takes
 * whatever room the question leaves and sits against the right edge of it, which
 * on any normal panel is room enough to read it whole. Shortening only happens where it genuinely
 * will not fit.
 *
 * It is claimed rather than merely allowed. `OptionMenu` holds its trigger against shrinking, which
 * suits the icons it was built around; overriding that to let it shrink let it collapse to a letter
 * and an ellipsis while most of the row stood empty, since a flex item told it may shrink and given
 * no reason to grow takes the smallest width its content permits.
 *
 * @param label - What is being decided.
 * @param options - The choices.
 * @param value - The choice in force.
 * @param onSelect - Called with the choice made.
 * @param isLabelHidden - Whether the question goes unwritten beside the menu, where something else,
 *   such as the setting row it answers, already says it. The menu is still named by it.
 * @returns The menu.
 */
const Choice = ({ label, options, value, onSelect, isLabelHidden = false }: ChoiceProps) => (
  <span className="flex items-center justify-between gap-4">
    {isLabelHidden ? null : <span className="w-32 shrink-0 text-sm text-muted">{label}</span>}
    <Select
      aria-label={label}
      size="sm"
      value={value}
      onValueChange={(next) => {
        if (next !== null) {
          onSelect(next);
        }
      }}
      className="min-w-0 flex-1"
    >
      {options.map((option) => (
        <SelectItem key={option.id} value={option.id}>
          {option.label}
        </SelectItem>
      ))}
    </Select>
  </span>
);

Choice.displayName = "Choice";

export { Choice };
