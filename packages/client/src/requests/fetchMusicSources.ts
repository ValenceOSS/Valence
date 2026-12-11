import { readFromServer } from '@ValenceClient/query/readFromServer';
import { sendToRequests } from '@ValenceClient/requests/sendToRequests';
import { MusicSourcesSchema } from '@ValenceContracts/schemas/MusicSources';
import type { Sent } from '@ValenceClient/requests/sendToRequests';
import type { MusicSources } from '@ValenceContracts/schemas/MusicSources';

const SOURCES = '/api/admin/requests/music-sources';

/**
 * Reads the order the kinds of source are tried in for a song on its own, and for an album.
 *
 * @returns The orders. An album order that is null searches every source at once.
 */
const fetchMusicSources = (): Promise<MusicSources> => readFromServer(SOURCES, MusicSourcesSchema);

/**
 * Changes the order the kinds of source are tried in for a song on its own, and for an album.
 *
 * @param sources - The orders, whole.
 * @returns Them as kept, or why not.
 */
const changeMusicSources = (sources: MusicSources): Promise<Sent<MusicSources>> =>
  sendToRequests(SOURCES, 'PUT', sources, async (response) =>
    MusicSourcesSchema.parse(await response.json()),
  );

export { changeMusicSources, fetchMusicSources };
