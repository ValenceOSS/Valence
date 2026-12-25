import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Checkbox } from '@ValenceLabs/core/components/Checkbox/Checkbox';
import { CheckboxGroup } from '@ValenceLabs/core/components/CheckboxGroup/CheckboxGroup';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import type { LibraryPickerProps } from './LibraryPicker.types';

/**
 * The libraries a piece of work can be pointed at, as tiles that each tick on and off, with how many
 * are chosen and one button to choose or clear them all.
 *
 * @param libraries - The libraries to choose from.
 * @param chosen - The ids of those chosen.
 * @param onChange - Called with the ids chosen once a tile is pressed.
 */
const LibraryPicker = ({ libraries, chosen, onChange }: LibraryPickerProps) => {
  const count = libraries.filter((library) => chosen.has(library.id)).length;
  const isEvery = libraries.length > 0 && count === libraries.length;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-muted">
          {say('screens.adminArea.libraryPicker.chosenOfCount', {
            chosen: count.toString(),
            count: libraries.length.toString(),
          })}
        </span>

        <Button
          variant="secondary"
          size="xs"
          onClick={() => {
            onChange(new Set(isEvery ? [] : libraries.map((library) => library.id)));
          }}
        >
          {isEvery ? say('common.clear') : say('screens.adminArea.libraryPicker.selectAll')}
        </Button>
      </div>

      <CheckboxGroup
        look="grid"
        value={libraries.filter((library) => chosen.has(library.id)).map((library) => library.id)}
        onValueChange={(next) => {
          onChange(new Set(next));
        }}
      >
        {libraries.map((library) => (
          <Checkbox
            key={library.id}
            name={library.id}
            value={library.id}
            look="card"
            label={library.name}
            description={
              library.itemCount === 1
                ? say('common.n1Item')
                : sayCount('common.count.items', library.itemCount)
            }
          />
        ))}
      </CheckboxGroup>
    </div>
  );
};

LibraryPicker.displayName = 'LibraryPicker';

export { LibraryPicker };
