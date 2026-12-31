import { ChevronDown as ChevronDownIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import type { PanelCardChoiceProps } from "@ValenceScreens/components/PanelCardChoice/PanelCardChoice.types";

/**
 * A choice in the corner of a card between ways of showing what it holds, such as how far back a
 * chart reaches: the one chosen in words, opening a menu of the rest. Drawn as the card's actions
 * are, transparent and small with the words first, so a card that can be shown several ways says
 * which way it is showing rather than laying every way out as a row of tabs.
 *
 * @param label - What is being chosen, read out and set above the choices.
 * @param options - The ways it can be shown, in the order they are offered.
 * @param value - The one chosen.
 * @param onSelect - Told which was chosen.
 */
const PanelCardChoice = ({ label, options, value, onSelect }: PanelCardChoiceProps) => (
  <Button variant="ghost" size="xs" tooltip={false} aria-label={label}>
    {options.find((option) => option.id === value)?.label ?? value}
    <Icon of={ChevronDownIcon} size={14} />
    <ButtonMenu align="end">
      <DropdownGroup label={label}>
        <DropdownRadioGroup
          value={value}
          onValueChange={(next: string) => {
            onSelect(next);
          }}
        >
          {options.map((option) => (
            <DropdownRadioItem key={option.id} value={option.id} closeOnClick>
              {option.label}
            </DropdownRadioItem>
          ))}
        </DropdownRadioGroup>
      </DropdownGroup>
    </ButtonMenu>
  </Button>
);

PanelCardChoice.displayName = "PanelCardChoice";

export { PanelCardChoice };
