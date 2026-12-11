import { say } from '@ValenceI18n/say';
import { readRefusal } from '@ValenceClient/admin/readRefusal';
import type { Refusal } from '@ValenceClient/admin/readRefusal';
import type { MusicBrainzServerChange } from '@ValenceContracts/schemas/MusicBrainzServer';

/**
 * Saves which MusicBrainz server music is looked up on, and whether musicbrainz.org is asked when
 * it can't be reached. The server checks a new address answers before keeping it.
 *
 * @param musicBrainz - The server's address, or nothing for musicbrainz.org, and whether to fall
 *   back.
 * @returns Why it was not saved, or nothing where it was.
 */
const saveMusicBrainzServer = async (musicBrainz: MusicBrainzServerChange): Promise<Refusal> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ musicBrainz }),
  }).catch(() => null);

  return response === null
    ? { message: say('common.theServerCouldNotBeReached') }
    : readRefusal(response);
};

export { saveMusicBrainzServer };
