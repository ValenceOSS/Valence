import type { MenuOption } from '@ValenceUI/OptionMenu.types';
import { MINUTES_IN } from '@ValenceScreens/admin/MINUTES_IN';
import { unitOfWait } from '@ValenceScreens/admin/unitOfWait';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * How long Valence waits before giving up on a download, in words: the name of the choice it is
 * where it is one, never where it never gives up, and otherwise the number in the largest unit it
 * is a whole number of, as in 90 minutes or 36 hours.
 *
 * @param minutes - The wait, or null for never.
 * @param choices - The waits that have names of their own, each by its minutes.
 * @returns The wait in words.
 */
const nameOfWait = (minutes: number | null, choices: readonly MenuOption[]): string => {
  if (minutes === null) {
    return say('common.never');
  }

  const named = choices.find((choice) => choice.id === String(minutes))?.label;

  if (named !== undefined) {
    return named;
  }

  const unit = unitOfWait(minutes);
  const count = minutes / MINUTES_IN[unit];

  return unit === 'minutes'
    ? sayCount('common.count.minutes', count)
    : unit === 'hours'
      ? sayCount('common.count.hours', count)
      : sayCount('common.count.days', count);
};

export { nameOfWait };
