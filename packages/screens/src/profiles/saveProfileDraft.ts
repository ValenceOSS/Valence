import { saveProfile, uploadProfilePhoto } from '@ValenceClient/profiles/fetchProfiles';
import { say } from '@ValenceI18n/say';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { chooseLanguageHere } from '@ValenceClient/language/chooseLanguageHere';
import { keepDeviceChoices } from './keepDeviceChoices';
import type { ProfileDraft } from '@ValenceScreens/components/ProfileSettings/ProfileSettings.types';

/**
 * Writes a profile editor's draft: any new photograph first, then the name, colour, face and the
 * rest, keeping the old name where the new one was left empty, and then what this device chose for
 * itself. A new language for the profile wins over one chosen on this device before, so the profile
 * speaks it here too.
 *
 * @param profile - The profile as the server holds it.
 * @param draft - What it should become.
 * @returns Why it was not all written, or null where it was.
 */
const saveProfileDraft = async (
  profile: ViewerProfile,
  draft: ProfileDraft,
): Promise<string | null> => {
  const refused = draft.photo === null ? null : await uploadProfilePhoto(profile.id, draft.photo);

  if (refused !== null) {
    return refused;
  }

  const saved = await saveProfile(
    profile.id,
    draft.name.trim() === '' ? profile.name : draft.name.trim(),
    draft.colour,
    draft.avatar,
    draft.askStillWatchingAfter,
    draft.showsWhatIamWatching,
    draft.prefersBestCopy,
    draft.discordPresence,
    draft.language,
    draft.showsSeasonalRows,
    draft.skipsIntros,
  );

  if (!saved) {
    return say('common.thoseChangesWereNotSaved');
  }

  if (draft.language !== profile.language) {
    chooseLanguageHere(null);
  }

  keepDeviceChoices(draft, draft.deviceWas);

  return null;
};

export { saveProfileDraft };
