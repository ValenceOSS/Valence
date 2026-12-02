import { askTheServer } from '@ValenceClient/session/askTheServer';
import { readFromServer } from '@ValenceClient/query/readFromServer';
import { z } from 'zod';
import { WayInSchema } from '@ValenceContracts/schemas/ViewerProfile';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { say } from '@ValenceI18n/say';
import { whySignInWasRefused } from '@ValenceClient/session/whySignInWasRefused';
import { readJson } from '@ValenceCore/functions/readJson';

const TwoFactorPendingSchema = z.object({ twoFactorRedirect: z.literal(true) });

const RefusalCodeSchema = z.object({ code: z.string() });

/**
 * Everybody who could sign in on this server, which is what the way-in screen shows before anybody
 * has. Names and faces only — enough to be picked from, and nothing that says anything about the
 * accounts behind them.
 */
const fetchEveryone = async (): Promise<
  (ViewerProfile & { pictureUrl?: string | undefined })[]
> => {
  return (await readFromServer('/api/profiles/everyone', WayInSchema)).profiles;
};

/**
 * Signs somebody in by the face they picked, for a household where the television is already signed
 * in to the account and choosing a profile is the whole of the ceremony.
 *
 * The one request to do with signing in that does not go through better-auth's client, and
 * deliberately so. It is not a second way of getting a session: the route it calls looks up the
 * address behind the face and hands it to `auth.api.signInEmail`, so better-auth issues this session
 * as it issues every other. What the route buys is that the address never reaches the browser —
 * picking a face is the whole point of a wall of faces, and typing an email is not picking a face.
 *
 * Making it a better-auth plugin instead would move the same lookup and the same call behind the
 * library's surface, and put a Valence idea — a household with profiles — into a library that has no
 * opinion about them. So it stays here, as the exception, named.
 *
 * @param profileId - Who picked.
 * @param password - The account's password.
 * @returns Whether it worked, and why not where it did not.
 */
const signInAsProfile = async (
  profileId: string,
  password: string,
): Promise<{ kind: 'signedIn' } | { kind: 'needsCode' } | { kind: 'refused'; reason: string }> => {
  const response = await askTheServer(`/api/profiles/${profileId}/sign-in`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ password }),
  }).catch(() => null);

  if (response === null) {
    return { kind: 'refused', reason: say('common.valenceCouldNotBeReached') };
  }

  const body = await response.text().catch(() => '');

  if (!response.ok) {
    return {
      kind: 'refused',
      reason: whySignInWasRefused(
        RefusalCodeSchema.safeParse(readJson(body)).data?.code,
        say('client.profiles.fetchEveryone.thatPasswordDidNotWork'),
      ),
    };
  }

  return TwoFactorPendingSchema.safeParse(JSON.parse(body === '' ? 'null' : body)).success
    ? { kind: 'needsCode' }
    : { kind: 'signedIn' };
};

export { fetchEveryone, signInAsProfile };
