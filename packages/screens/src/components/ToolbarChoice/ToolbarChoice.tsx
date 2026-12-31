import { ChevronDown as ChevronDownFilledIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import type {
  ToolbarChoiceProps,
  ToolbarOption,
} from "@ValenceScreens/components/ToolbarChoice/ToolbarChoice.types";

/**
 * Splits the options into runs by their group, keeping the order they came in.
 *
 * @param options - The options.
 * @returns The runs, each with the group it is under, or null for none.
 */
const runsOf = (options: readonly ToolbarOption[]) =>
  options.reduce<{ group: string | null; options: ToolbarOption[] }[]>((runs, option) => {
    const group = option.group ?? null;
    const last = runs.at(-1);

    if (last !== undefined && last.group === group) {
      last.options.push(option);

      return runs;
    }

    return [...runs, { group, options: [option] }];
  }, []);

/**
 * A quiet choice in a panel's toolbar: the choice in force as words with a chevron, opening a menu
 * of the others, grouped where they have groups.
 *
 * @param label - What the choice is, read out.
 * @param options - What can be chosen.
 * @param value - The option chosen.
 * @param onValueChange - Told the option chosen.
 * @param icon - A mark before the words, where the option chosen has none of its own.
 * @param count - How many things the choice in force holds, shown after its name.
 * @param disabled - Whether it cannot be changed.
 */
const ToolbarChoice = ({
  label,
  options,
  value,
  onValueChange,
  icon,
  count,
  disabled = false,
}: ToolbarChoiceProps) => {
  const chosen = options.find((option) => option.id === value);
  const shownIcon = chosen?.icon ?? icon;

  return (
    <Button
      variant="subtle"
      size="xs"
      aria-label={label}
      disabled={disabled}
      {...(shownIcon === undefined ? {} : { icon: shownIcon })}
      className="shrink-0 gap-1.5"
    >
      <span className="max-w-48 truncate">{chosen?.label ?? ""}</span>
      {count === undefined ? null : (
        <span className="tabular-nums text-muted">{count.toLocaleString()}</span>
      )}
      <Icon of={ChevronDownFilledIcon} size={12} tone="muted" />
      <ButtonMenu align="start">
        {runsOf(options).map((run) => {
          const items = run.options.map((option) => (
            <DropdownItem
              key={option.id}
              {...(option.icon === undefined ? {} : { icon: option.icon })}
              current={option.id === value}
              onClick={() => {
                onValueChange(option.id);
              }}
            >
              {option.label}
            </DropdownItem>
          ));

          return run.group === null ? (
            items
          ) : (
            <DropdownGroup key={run.group} label={run.group}>
              {items}
            </DropdownGroup>
          );
        })}
      </ButtonMenu>
    </Button>
  );
};

ToolbarChoice.displayName = "ToolbarChoice";

export { ToolbarChoice };
