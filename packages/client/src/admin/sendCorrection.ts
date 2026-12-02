import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import { say } from '@ValenceI18n/say';

/**
 * Sends a correction and says what went wrong with it, where anything did.
 *
 * @param path - Where the correction goes.
 * @param method - Whether it is made or forgotten.
 * @param body - What is chosen, where anything is.
 * @returns Nothing where it was taken, or why it was not.
 */
const sendCorrection = async (
  path: string,
  method: string,
  body?: object,
): Promise<string | null> => {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    ...(body === undefined
      ? {}
      : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  }).catch(() => null);

  if (response === null) {
    return say('common.theServerCouldNotBeReached');
  }

  if (response.ok) {
    return null;
  }

  const said = RefusalSchema.safeParse(await response.json().catch(() => null));

  return said.success
    ? said.data.error
    : say('client.admin.fetchCorrections.thatCouldNotBeChanged');
};

export { sendCorrection };
