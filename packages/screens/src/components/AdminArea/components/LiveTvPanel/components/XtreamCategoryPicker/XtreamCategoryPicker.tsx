import { useState } from 'react';
import { Checkbox } from '@ValenceUI/Checkbox';
import { TextField } from '@ValenceUI/TextField';
import { t } from '@ValenceI18n/t';
import type { XtreamCategoryPickerProps } from './XtreamCategoryPicker.types';

/**
 * An Xtream provider's live categories in a framed list, a line each, ticked to bring its channels
 * in or not, with how many channels each holds and whether the provider marks them as for adults
 * at the end of the line.
 *
 * Providers list hundreds of categories and tens of thousands of channels, so the list can be
 * narrowed by name, and one box at its head ticks or clears every category the search shows: find
 * "UK", tick them all. Beside it, what the ticked categories add up to, so the size of what is
 * coming in is plain before it is added.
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
    <div className="flex flex-col gap-4">
      <TextField
        label={t('screens.adminArea.liveTvPanel.findACategory')}
        type="search"
        value={search}
        onValueChange={setSearch}
      />

      <div className="overflow-hidden rounded-xl border border-line">
        <div className="flex items-center justify-between gap-3 border-b border-line bg-[var(--surface-hover)] px-4 py-3">
          <Checkbox
            label={t('screens.adminArea.liveTvPanel.everyCategoryShown')}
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
          <span className="shrink-0 text-xs text-text-muted" aria-live="polite">
            {t('screens.adminArea.liveTvPanel.channelsFromCategories', {
              channels: t('common.count.channels', { count: channels }),
              categories: t('screens.adminArea.liveTvPanel.count.categories', {
                count: chosen.size,
              }),
            })}
          </span>
        </div>

        <div className="flex max-h-80 flex-col overflow-y-auto py-2">
          {shown.length === 0 ? (
            <p className="px-4 py-4 text-sm text-text-muted">
              {t('screens.adminArea.liveTvPanel.noCategoryMatches')}
            </p>
          ) : (
            shown.map((category) => (
              <div
                key={category.id}
                className="flex items-center justify-between gap-3 px-4 py-2.5"
              >
                <Checkbox
                  label={category.name}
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
                <span className="shrink-0 text-xs tabular-nums text-text-muted">
                  {category.isAdult
                    ? t('screens.adminArea.liveTvPanel.channelsForAdults', {
                        channels: t('common.count.channels', { count: category.channelCount }),
                      })
                    : t('common.count.channels', { count: category.channelCount })}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

XtreamCategoryPicker.displayName = 'XtreamCategoryPicker';

export { XtreamCategoryPicker };
