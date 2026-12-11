import { readFromServer } from '@ValenceClient/query/readFromServer';
import { sendToRequests } from '@ValenceClient/requests/sendToRequests';
import { MusicSourcesAnswerSchema } from '@ValenceContracts/schemas/MusicSources';
import type { Sent } from '@ValenceClient/requests/sendToRequests';
import type { MusicSourcesAnswer } from '@ValenceContracts/schemas/MusicSources';

const SOURCES = '/api/admin/requests/music-sources';

/**
 * Reads the order the kinds of source are tried in for a song on its own, and for an album, and
 * which kinds of source the server has.
 *
 * @returns The orders and the kinds there are. An album order that is null searches every source at
 *   once.
 */
const fetchMusicSources = (): Promise<MusicSourcesAnswer> =>
  readFromServer(SOURCES, MusicSourcesAnswerSchema);

/**
 * Changes the order the kinds of source are tried in for a song on its own, and for an album.
 *
 * @param sources - The orders, whole.
 * @returns Them as kept with the kinds of source there are, or why not.
 */
const changeMusicSources = (sources: MusicSourcesAnswer): Promise<Sent<MusicSourcesAnswer>> =>
  sendToRequests(
    SOURCES,
    'PUT',
    { songs: sources.songs, albums: sources.albums },
    async (response) => MusicSourcesAnswerSchema.parse(await response.json()),
  );

export { changeMusicSources, fetchMusicSources };
