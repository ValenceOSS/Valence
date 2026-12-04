import { AudiobookPreferencesSchema } from '@ValenceContracts/schemas/AudiobookPreferences';
import { readFromServer } from '@ValenceClient/query/readFromServer';
import type {
  AudiobookFollow,
  AudiobookHidden,
  AudiobookPreferences,
} from '@ValenceContracts/schemas/AudiobookPreferences';

/**
 * The series and authors this profile follows, and what it does not want suggested.
 *
 * @returns The preferences.
 */
const fetchAudiobookPreferences = (): Promise<AudiobookPreferences> =>
  readFromServer('/api/books/discover/preferences', AudiobookPreferencesSchema);

/**
 * Sends one change to what this profile follows or has hidden.
 *
 * @param path - Where.
 * @param method - How.
 * @param body - What, where anything.
 * @returns Whether it was saved.
 */
const change = async (path: string, method: 'PUT' | 'DELETE', body?: object): Promise<boolean> => {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    ...(body === undefined
      ? {}
      : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Follows a series or an author, or stops.
 *
 * @param follow - What.
 * @param isFollowed - Whether it is followed now.
 * @returns Whether it was saved.
 */
const followAudiobooks = (follow: AudiobookFollow, isFollowed: boolean): Promise<boolean> =>
  isFollowed
    ? change('/api/books/discover/follows', 'PUT', follow)
    : change(
        `/api/books/discover/follows/${follow.kind}/${encodeURIComponent(follow.key)}`,
        'DELETE',
      );

/**
 * Stops suggesting a book, or anything by an author, read by a narrator or in a genre, or starts
 * again.
 *
 * @param hidden - What.
 * @param isHidden - Whether it is hidden now.
 * @returns Whether it was saved.
 */
const hideAudiobooks = (hidden: AudiobookHidden, isHidden: boolean): Promise<boolean> =>
  isHidden
    ? change('/api/books/discover/hidden', 'PUT', hidden)
    : change(
        `/api/books/discover/hidden/${hidden.kind}/${encodeURIComponent(hidden.key)}`,
        'DELETE',
      );

export { fetchAudiobookPreferences, followAudiobooks, hideAudiobooks };
