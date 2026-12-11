import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import { MusicPreferencesSchema } from '@ValenceContracts/schemas/MusicPreferences';
import type {
  MusicPreferences,
  MusicPreferencesChange,
} from '@ValenceContracts/schemas/MusicPreferences';

/**
 * Changes some of what this profile chose for its music, leaving the rest as it was.
 *
 * @param change - What to change.
 * @returns Everything the profile has chosen now, or nothing where it could not be kept.
 */
const saveMusicPreferences = async (
  change: MusicPreferencesChange,
): Promise<MusicPreferences | null> => {
  const response = await fetch('/api/music/preferences', {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(change),
  }).catch(() => null);

  if (response === null || !response.ok) {
    return null;
  }

  const read = MusicPreferencesSchema.safeParse(
    await response
      .json()
      .then((value) => JsonValueSchema.parse(value))
      .catch(() => null),
  );

  return read.success ? read.data : null;
};

export { saveMusicPreferences };
