import { readFromServer } from '@ValenceClient/query/readFromServer';
import { MusicReleasesSchema } from '@ValenceContracts/schemas/MusicReleases';
import type { MusicReleases } from '@ValenceContracts/schemas/MusicReleases';

/**
 * Reads the records the artists in the library have just put out or have on the way, each saying
 * where it stands with this server and when it is out.
 *
 * @returns The records.
 */
const fetchMusicReleases = (): Promise<MusicReleases> =>
  readFromServer('/api/requests/catalogue/music-releases', MusicReleasesSchema);

export { fetchMusicReleases };
