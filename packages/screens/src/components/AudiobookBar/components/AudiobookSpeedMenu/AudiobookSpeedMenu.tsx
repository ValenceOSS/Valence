import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import { LISTENING_CHOICES } from "@ValenceClient/books/LISTENING_CHOICES";
import type { AudiobookSpeedMenuProps } from "@ValenceScreens/components/AudiobookBar/components/AudiobookSpeedMenu/AudiobookSpeedMenu.types";
import { t } from "@ValenceI18n/t";

/**
 * Says a speed the way the menu lists it.
 *
 * @param speed - How much faster than read it plays.
 * @returns The words, such as "1.25×".
 */
const speedLabel = (speed: number): string => `${speed.toString()}×`;

/**
 * How fast the book plays, as the bar's quiet menu showing the speed it is at.
 *
 * @param state - What the player is doing.
 * @param player - The player to drive.
 */
const AudiobookSpeedMenu = ({ state, player }: AudiobookSpeedMenuProps) => (
  <Button
    variant="ghost"
    size="sm"
    morph={false}
    tooltip={false}
    aria-label={t("common.speed")}
    className="shrink-0 px-2 text-xs font-semibold tabular-nums"
  >
    {speedLabel(state.speed)}
    <ButtonMenu align="end">
      <DropdownGroup label={t("common.speed")}>
        <DropdownRadioGroup
          value={state.speed.toString()}
          onValueChange={(id: string) => {
            player.setSpeed(Number(id));
          }}
        >
          {LISTENING_CHOICES.speeds.map((speed) => (
            <DropdownRadioItem key={speed} value={speed.toString()}>
              {speedLabel(speed)}
            </DropdownRadioItem>
          ))}
        </DropdownRadioGroup>
      </DropdownGroup>
    </ButtonMenu>
  </Button>
);

AudiobookSpeedMenu.displayName = "AudiobookSpeedMenu";

export { AudiobookSpeedMenu };
