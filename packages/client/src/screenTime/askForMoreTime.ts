import { readRefusal } from '@ValenceClient/admin/readRefusal';
import type { MoreTime } from '@ValenceContracts/schemas/ScreenTime';
import { say } from '@ValenceI18n/say';

/**
 * Asks for more screen time for the profile watching on this device, with the account owner's PIN
 * to say they agreed, there and then.
 *
 * @param minutes - How much more.
 * @param pin - The account owner's PIN.
 * @returns Why it was refused, in the server's words, or nothing where the time was given.
 */
const askForMoreTime = async (
  minutes: MoreTime['minutes'],
  pin: string,
): Promise<string | null> => {
  const response = await fetch('/api/profiles/screen-time/more', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ minutes, pin }),
  }).catch(() => null);

  if (response === null) {
    return say('common.valenceCouldNotBeReached');
  }

  return (await readRefusal(response))?.message ?? null;
};

export { askForMoreTime };
