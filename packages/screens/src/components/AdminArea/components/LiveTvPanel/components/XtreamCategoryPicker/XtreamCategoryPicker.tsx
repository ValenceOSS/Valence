import { useState } from 'react';
import { Checkbox } from '@ValenceUI/Checkbox';
import { TextField } from '@ValenceUI/TextField';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import type { XtreamCategoryPickerProps } from './XtreamCategoryPicker.types';

/**
 * An Xtream provider's live categories, each ticked to bring its channels in or not, with how many
 * channels each holds and whether the provider marks them as for adults.
 *
 * Providers list hundreds of categories and tens of thousands of channels, so the list can be
 * narrowed by name, and one box above it ticks or clears every category the search shows: find
 * "UK", tick them all. Below, what the ticked categories add up to, so the size of what is coming
 * in is plain before it is added.
 *
 * @param categories - The provider's categories, in its order.
 * @param chosen - The ids of the ticked categories.
 * @param onChange - Called with the ids ticked once a box changes.
 * @param isDisabled - Whether the boxes are held still, while the choice is being saved.
 */
const XtreamCategoryPicker = ({
  categories,
  chosen,
  onChange,
  isDisabled = false,
}: XtreamCategoryPickerProps) => {
  const [search, setSearch] = useState('');
  const looked = search.trim().toLocaleLowerCase();
  const shown =
    looked === ''
      ? categories
      : categories.filter((category) => category.name.toLocaleLowerCase().includes(looked));
  const shownChosen = shown.filter((category) => chosen.has(category.id)).length;
  const channels = categories
    .filter((category) => chosen.has(category.id))
    .reduce((sum, category) => sum + category.channelCount, 0);

  return (
    <div className="flex flex-col gap-3">
      <TextField
        label={say('screens.adminArea.liveTvPanel.findACategory')}
        type="search"
        value={search}
        onValueChange={setSearch}
      />

      <Checkbox
        label={say('screens.adminArea.liveTvPanel.everyCategoryShown')}
        checked={shown.length > 0 && shownChosen === shown.length}
        isMixed={shownChosen > 0 && shownChosen < shown.length}
        disabled={isDisabled || shown.length === 0}
        onCheckedChange={(isChecked) => {
          const next = new Set(chosen);

          for (const category of shown) {
            if (isChecked) {
              next.add(category.id);
            } else {
              next.delete(category.id);
            }
          }

          onChange(next);
        }}
      />

      <div className="flex max-h-72 flex-col gap-3 overflow-y-auto border-s border-line ps-4">
        {shown.length === 0 ? (
          <p className="text-sm text-text-muted">
            {say('screens.adminArea.liveTvPanel.noCategoryMatches')}
          </p>
        ) : (
          shown.map((category) => (
            <Checkbox
              key={category.id}
              label={category.name}
              description={
                category.isAdult
                  ? say('screens.adminArea.liveTvPanel.channelsForAdults', {
                      channels: sayCount('common.count.channels', category.channelCount),
                    })
                  : sayCount('common.count.channels', category.channelCount)
              }
              checked={chosen.has(category.id)}
              disabled={isDisabled}
              onCheckedChange={(isChecked) => {
                const next = new Set(chosen);

                if (isChecked) {
                  next.add(category.id);
                } else {
                  next.delete(category.id);
                }

                onChange(next);
              }}
            />
          ))
        )}
      </div>

      <p className="text-sm text-text-muted" aria-live="polite">
        {say('screens.adminArea.liveTvPanel.channelsFromCategories', {
          channels: sayCount('common.count.channels', channels),
          categories: sayCount('screens.adminArea.liveTvPanel.count.categories', chosen.size),
        })}
      </p>
    </div>
  );
};

XtreamCategoryPicker.displayName = 'XtreamCategoryPicker';

export { XtreamCategoryPicker };
