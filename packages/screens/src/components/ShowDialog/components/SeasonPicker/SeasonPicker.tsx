import { nameSeason } from '@ValenceClient/library/nameSeason';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import { DropdownRadioGroup } from '@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup';
import { DropdownRadioItem } from '@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem';
import type { SeasonPickerProps } from './SeasonPicker.types';
import { say } from '@ValenceI18n/say';

const idOf = (seasonNumber: number | null): string => String(seasonNumber ?? 'specials');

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
    onChange(id === 'specials' ? null : Number(id));
  };

  return (
    <Button variant="secondary" aria-label={say('common.season')}>
      {nameSeason(value)}
      <ButtonMenu align="end">
        <DropdownRadioGroup value={idOf(value)} onValueChange={choose}>
          {seasons.map((one) => (
            <DropdownRadioItem
              key={idOf(one.seasonNumber)}
              value={idOf(one.seasonNumber)}
              closeOnClick
            >
              {one.isHeld
                ? nameSeason(one.seasonNumber)
                : `${nameSeason(one.seasonNumber)} · ${say('common.notInTheLibrary')}`}
            </DropdownRadioItem>
          ))}
        </DropdownRadioGroup>
      </ButtonMenu>
    </Button>
  );
};

SeasonPicker.displayName = 'SeasonPicker';

export { SeasonPicker };
