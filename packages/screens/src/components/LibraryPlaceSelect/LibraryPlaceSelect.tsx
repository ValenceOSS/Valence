import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectGroup } from '@ValenceLabs/core/components/SelectGroup/SelectGroup';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import type { LibraryPlace, LibraryPlaceSelectProps } from './LibraryPlaceSelect.types';

/**
 * Splits libraries into runs by the place they come from, keeping the order they came in.
 *
 * @param places - The libraries, each with its place.
 * @returns The runs, each with the place it is from.
 */
const runsOf = (places: readonly LibraryPlace[]) =>
  places.reduce<{ group: string | null; places: LibraryPlace[] }[]>((runs, place) => {
    const last = runs.at(-1);

    if (last !== undefined && last.group === place.group) {
      last.places.push(place);

      return runs;
    }

    return [...runs, { group: place.group, places: [place] }];
  }, []);

/**
 * A small toolbar choice of library, the libraries grouped under the server each comes from where
 * some come from linked servers, with a choice of every library first where one is named.
 *
 * @param label - What the choice is, read out.
 * @param places - The libraries to choose from, each with the place it comes from.
 * @param value - The library chosen, or `all` for every one.
 * @param onValueChange - Told the library chosen.
 * @param everything - What choosing every library is called, where it can be chosen.
 * @param disabled - Whether it cannot be changed.
 */
const LibraryPlaceSelect = ({
  label,
  places,
  value,
  onValueChange,
  everything,
  disabled = false,
}: LibraryPlaceSelectProps) => (
  <Select
    size="sm"
    aria-label={label}
    value={value}
    disabled={disabled}
    onValueChange={(next) => {
      if (next !== null) {
        onValueChange(next);
      }
    }}
  >
    {everything === undefined ? null : <SelectItem value="all">{everything}</SelectItem>}
    {runsOf(places).map((run) =>
      run.group === null ? (
        run.places.map((place) => (
          <SelectItem key={place.id} value={place.id}>
            {place.label}
          </SelectItem>
        ))
      ) : (
        <SelectGroup key={run.group} label={run.group}>
          {run.places.map((place) => (
            <SelectItem key={place.id} value={place.id}>
              {place.label}
            </SelectItem>
          ))}
        </SelectGroup>
      ),
    )}
  </Select>
);

LibraryPlaceSelect.displayName = 'LibraryPlaceSelect';

export { LibraryPlaceSelect };
