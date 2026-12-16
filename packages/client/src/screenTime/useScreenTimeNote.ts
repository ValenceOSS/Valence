import { useScreenTime } from '@ValenceClient/screenTime/useScreenTime';
import { say } from '@ValenceI18n/say';

/**
 * What a player quietly says of the screen time of the profile watching: how many minutes are left
 * while they run down, or that it is up once what is playing ends, and nothing otherwise.
 *
 * @returns The note, or nothing.
 */
const useScreenTimeNote = (): string | null => {
  const { standing, minutesLeft } = useScreenTime(true);

  if (standing?.state === 'finishing') {
    return say('screens.screenTime.screenTimeIsUpAfterThis');
  }

  return minutesLeft === null
    ? null
    : say('screens.screenTime.minutesOfScreenTimeLeft', { minutes: minutesLeft });
};

export { useScreenTimeNote };
