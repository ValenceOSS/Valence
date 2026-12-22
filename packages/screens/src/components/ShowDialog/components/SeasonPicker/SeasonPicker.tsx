import { nameSeason } from '@ValenceClient/library/nameSeason';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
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
    <Select
      aria-label={say('common.season')}
      value={idOf(value)}
      onValueChange={(next) => {
        if (next !== null) {
          choose(next);
        }
      }}
    >
      {seasons.map((one) => (
        <SelectItem
          key={idOf(one.seasonNumber)}
          value={idOf(one.seasonNumber)}
          {...(one.isHeld ? {} : { detail: say('common.notInTheLibrary') })}
        >
          {nameSeason(one.seasonNumber)}
        </SelectItem>
      ))}
    </Select>
  );
};

SeasonPicker.displayName = 'SeasonPicker';

export { SeasonPicker };
