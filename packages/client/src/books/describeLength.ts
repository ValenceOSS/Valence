import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const UNDER_A_MINUTE = 59.5;

/**
 * Says how long something lasts in hours and minutes, the way a person would round it, or in
 * seconds where it lasts less than a minute.
 *
 * @param seconds - How long it lasts.
 * @returns The words, such as "2 h 5 min" or "20 sec", and never less than a second.
 */
const describeLength = (seconds: number): string => {
  if (seconds < UNDER_A_MINUTE) {
    return sayCount('common.count.secondsShort', Math.max(Math.round(seconds), 1));
  }

  const minutes = Math.round(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const over = minutes % 60;

  if (hours === 0) {
    return sayCount('common.count.minutesShort', minutes);
  }

  return over === 0
    ? sayCount('common.count.hoursShort', hours)
    : say('client.books.describeLength.hoursHOverMin', {
        hours: hours.toString(),
        over: over.toString(),
      });
};

export { describeLength };
