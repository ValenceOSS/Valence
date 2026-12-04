import { readFromServer } from '@ValenceClient/query/readFromServer';
import type { Language } from '@ValenceI18n/LANGUAGES';
import { readRefusal } from '@ValenceClient/admin/readRefusal';
import { say } from '@ValenceI18n/say';
import { ViewerProfileListSchema } from '@ValenceContracts/schemas/ViewerProfile';
import type { Avatar, ProfileColour, ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type { DiscordPresence } from '@ValenceContracts/schemas/DiscordPresence';

/**
 * The profiles on this account, each with their own history, favourites and watch progress.
 */
const fetchProfiles = async (): Promise<ViewerProfile[]> => {
  return (await readFromServer('/api/profiles', ViewerProfileListSchema)).profiles;
};

/**
 * Adds somebody to this account, with their own history, favourites and watch progress.
 *
 * @param name - What to call them.
 * @param colour - The colour their face is drawn in.
 * @param avatar - What to draw them as, where they chose something other than a colour.
 * @returns Whether they were added.
 */
const createProfile = async (
  name: string,
  colour: ProfileColour,
  avatar?: Avatar,
): Promise<boolean> => {
  const response = await fetch('/api/profiles', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(avatar === undefined ? { name, colour } : { name, colour, avatar }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Changes what a profile is called and what it is drawn as. Nothing it has watched, kept or got part
 * way through is affected: those hang off the profile itself rather than off its name.
 *
 * @param profileId - The profile to change.
 * @param name - What to call them.
 * @param colour - The colour their face is drawn in.
 * @param avatar - What to draw them as, where they chose something other than a colour.
 * @param askStillWatchingAfter - How many episodes to play before asking whether they are still there.
 * @param showsWhatIamWatching - Whether others are shown what they are watching.
 * @param prefersBestCopy - Whether they would rather be played the best copy of a title, wherever it is.
 * @param discordPresence - How their status looks on Discord, from the desktop app.
 * @param language - The language they speak wherever they watch, or nothing to follow the server.
 * @param showsSeasonalRows - Whether their home page shows the films of the season, such as Christmas.
 * @param skipsIntros - Whether the player skips an episode's intro by itself as it reaches it.
 * @returns Whether the change was written.
 */
const saveProfile = async (
  profileId: string,
  name: string,
  colour: ProfileColour,
  avatar?: Avatar,
  askStillWatchingAfter?: number,
  showsWhatIamWatching?: boolean,
  prefersBestCopy?: boolean,
  discordPresence?: DiscordPresence,
  language?: Language | null,
  showsSeasonalRows?: boolean,
  skipsIntros?: boolean,
): Promise<boolean> => {
  const response = await fetch(`/api/profiles/${profileId}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name,
      colour,
      ...(avatar === undefined ? {} : { avatar }),
      ...(askStillWatchingAfter === undefined ? {} : { askStillWatchingAfter }),
      ...(showsWhatIamWatching === undefined ? {} : { showsWhatIamWatching }),
      ...(prefersBestCopy === undefined ? {} : { prefersBestCopy }),
      ...(discordPresence === undefined ? {} : { discordPresence }),
      ...(language === undefined ? {} : { language }),
      ...(showsSeasonalRows === undefined ? {} : { showsSeasonalRows }),
      ...(skipsIntros === undefined ? {} : { skipsIntros }),
    }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Uploads somebody's own photograph for a profile, which replaces whatever it was drawn as.
 *
 * @param profileId - The profile.
 * @param photo - The photograph.
 * @param type - What kind of picture it is, where the photograph does not say, as a phone's does not.
 * @returns Why it was refused, in the server's words where it gave any, or null where it was kept.
 */
const uploadProfilePhoto = async (
  profileId: string,
  photo: Blob,
  type = photo.type,
): Promise<string | null> => {
  const response = await fetch(`/api/profiles/${profileId}/photo`, {
    method: 'PUT',
    headers: { 'content-type': type },
    body: photo,
  }).catch(() => null);

  if (response === null) {
    return say('common.thatPictureCouldNotBeSent');
  }

  return (await readRefusal(response))?.message ?? null;
};

/**
 * Removes somebody from this account, and everything hanging off them — their history, their
 * favourites, where they had got to.
 *
 * @param profileId - The profile to remove.
 */
const removeProfile = async (profileId: string): Promise<boolean> => {
  const response = await fetch(`/api/profiles/${profileId}`, { method: 'DELETE' }).catch(
    () => null,
  );

  return response !== null && response.ok;
};

export { fetchProfiles, createProfile, saveProfile, removeProfile, uploadProfilePhoto };
