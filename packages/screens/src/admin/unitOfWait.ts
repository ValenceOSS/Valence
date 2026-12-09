import { MINUTES_IN } from '@ValenceScreens/admin/MINUTES_IN';
import type { WaitUnit } from '@ValenceScreens/admin/WaitUnit';

/**
 * The largest unit a wait in minutes is a whole number of, so it reads as few as it can: days,
 * then hours, then minutes.
 *
 * @param minutes - The wait.
 * @returns The unit to say it in.
 */
const unitOfWait = (minutes: number): WaitUnit =>
  minutes % MINUTES_IN.days === 0 ? 'days' : minutes % MINUTES_IN.hours === 0 ? 'hours' : 'minutes';

export { unitOfWait };
