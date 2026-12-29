import { useScreenTime } from '@ValenceClient/screenTime/useScreenTime';
import { t } from '@ValenceI18n/t';

/**
 * What a player quietly says of the screen time of the profile watching: how many minutes are left
 * while they run down, or that it is up once what is playing ends, and nothing otherwise.
 *
 * @returns The note, or nothing.
 */
const useScreenTimeNote = (): string | null => {
  const { standing, minutesLeft } = useScreenTime(true);

  if (standing?.state === 'finishing') {
    return t('screens.screenTime.screenTimeIsUpAfterThis');
  }

  return minutesLeft === null
    ? null
    : t('screens.screenTime.minutesOfScreenTimeLeft', { minutes: minutesLeft });
};

export { useScreenTimeNote };
