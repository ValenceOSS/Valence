import { sayCount } from '@ValenceI18n/sayCount';
import type { WaitUnit } from '@ValenceScreens/admin/WaitUnit';

/**
 * The word for a unit of a wait, as the number before it needs it: one hour, two hours.
 *
 * @param unit - The unit.
 * @param count - The number before it.
 * @returns The word.
 */
const countOfWait = (unit: WaitUnit, count: number): string =>
  unit === 'minutes'
    ? sayCount('screens.giveUpRulesList.waitChoice.minutes', count)
    : unit === 'hours'
      ? sayCount('screens.giveUpRulesList.waitChoice.hours', count)
      : sayCount('core.partsOfTimeLeft.days', count);

export { countOfWait };
