import { nameSeason } from "@ValenceClient/library/nameSeason";
import { ChevronDown as ChevronDownIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import type { SeasonPickerProps } from "@ValenceScreens/components/ShowDialog/components/SeasonPicker/SeasonPicker.types";
import { t } from "@ValenceI18n/t";

const idOf = (seasonNumber: number | null): string => String(seasonNumber ?? "specials");

/**
 * Chooses which season of a programme to read, as a menu drawn as one part of a joined row of
 * controls, so it lists every season at once however many there are. A season the library does
 * not hold is still offered, and said not to be held.
 *
 * @param seasons - Every season to choose from, in order, and whether the library holds each.
 * @param value - The season being read.
 * @param onChange - Told the season chosen.
 */
const SeasonPicker = ({ seasons, value, onChange }: SeasonPickerProps) => {
  const choose = (id: string) => {
    onChange(id === "specials" ? null : Number(id));
  };

  return (
    <Button variant="secondary" aria-label={t("common.season")}>
      {nameSeason(value)}
      <Icon
        of={ChevronDownIcon}
        size={16}
        tone="muted"
        className="flex-none transition-[rotate] duration-200 ease-(--ease-out) in-data-popup-open:rotate-180 motion-reduce:transition-none"
      />
      <ButtonMenu align="end">
        <DropdownGroup label={t("common.season")}>
          <DropdownRadioGroup value={idOf(value)} onValueChange={choose}>
            {seasons.map((one) => (
              <DropdownRadioItem
                key={idOf(one.seasonNumber)}
                value={idOf(one.seasonNumber)}
                {...(one.isHeld ? {} : { detail: t("common.notInTheLibrary") })}
                closeOnClick
              >
                {nameSeason(one.seasonNumber)}
              </DropdownRadioItem>
            ))}
          </DropdownRadioGroup>
        </DropdownGroup>
      </ButtonMenu>
    </Button>
  );
};

SeasonPicker.displayName = "SeasonPicker";

export { SeasonPicker };
