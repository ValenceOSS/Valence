import type { MenuOption } from '@ValenceUI/OptionMenu.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import type { WaitUnit } from '@ValenceScreens/admin/WaitUnit';

/**
 * How long Valence waits before giving up on a download, in words: the name of the choice it is
 * where it is one, never where it never gives up, and otherwise the number in its unit.
 *
 * @param wait - The wait, or null for never.
 * @param unit - What the wait is counted in.
 * @param choices - The waits that have names of their own.
 * @returns The wait in words.
 */
const nameOfWait = (
  wait: number | null,
  unit: WaitUnit,
  choices: readonly MenuOption[],
): string => {
  if (wait === null) {
    return say('common.never');
  }

  return (
    choices.find((choice) => choice.id === String(wait))?.label ??
    (unit === 'minutes'
      ? sayCount('common.count.minutes', wait)
      : sayCount('common.count.hours', wait))
  );
};

export { nameOfWait };
