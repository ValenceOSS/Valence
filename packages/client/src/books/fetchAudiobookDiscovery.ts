import {
  AudiobookDiscoverySchema,
  AudiobookRequestKeySchema,
} from '@ValenceContracts/schemas/AudiobookDiscovery';
import { readFromServer } from '@ValenceClient/query/readFromServer';
import type { AudiobookDiscovery } from '@ValenceContracts/schemas/AudiobookDiscovery';

/**
 * The audiobooks to listen to next, worked out from what this profile has listened to.
 *
 * @returns The shelves.
 */
const fetchAudiobookDiscovery = (): Promise<AudiobookDiscovery> =>
  readFromServer('/api/books/discover', AudiobookDiscoverySchema);

/**
 * The Open Library work a discovered audiobook is asked for by.
 *
 * @param title - The book's title.
 * @param author - Who wrote it, where known.
 * @returns The work's number, or null where Open Library has none.
 */
const fetchAudiobookRequestKey = async (
  title: string,
  author: string | null,
): Promise<number | null> =>
  (
    await readFromServer(
      `/api/books/discover/request-key?${new URLSearchParams({
        title,
        ...(author === null ? {} : { author }),
      }).toString()}`,
      AudiobookRequestKeySchema,
    )
  ).openLibraryId;

export { fetchAudiobookDiscovery, fetchAudiobookRequestKey };
