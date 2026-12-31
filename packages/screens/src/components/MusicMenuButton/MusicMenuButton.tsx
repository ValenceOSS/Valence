import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import type { MusicMenuButtonProps } from "@ValenceScreens/components/MusicMenuButton/MusicMenuButton.types";

/**
 * A button in a music page's top bar that says what is picked and opens a menu of the choices to
 * pick from instead, each a titled set of which one is on.
 *
 * @param label - What it chooses, for anybody not looking at it.
 * @param icon - The icon before what it says.
 * @param shows - What it says: what is picked now.
 * @param choices - Each set of options, which is on, and what to do when another is picked.
 */
const MusicMenuButton = ({ label, icon, shows, choices }: MusicMenuButtonProps) => (
  <Button
    variant="secondary"
    size="sm"
    icon={icon}
    aria-label={label}
    tooltip={false}
    morph={false}
  >
    {shows}
    <ButtonMenu align="start">
      {choices.map((choice) => (
        <DropdownGroup key={choice.label} label={choice.label}>
          <DropdownRadioGroup
            value={choice.value}
            onValueChange={(id: string) => {
              choice.onChange(id);
            }}
          >
            {choice.options.map((option) => (
              <DropdownRadioItem key={option.id} value={option.id}>
                {option.label}
              </DropdownRadioItem>
            ))}
          </DropdownRadioGroup>
        </DropdownGroup>
      ))}
    </ButtonMenu>
  </Button>
);

MusicMenuButton.displayName = "MusicMenuButton";

export { MusicMenuButton };
