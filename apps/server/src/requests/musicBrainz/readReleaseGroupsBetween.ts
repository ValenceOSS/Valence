/* oxlint-disable valence/no-hard-coded-strings -- a MusicBrainz search query */
import { z } from 'zod';
import { MusicBrainzReleaseGroupSchema } from '@ValenceServer/requests/musicBrainz/MusicBrainzReleaseGroupSchema';
import type { MusicBrainzReleaseGroup } from '@ValenceServer/requests/musicBrainz/MusicBrainzReleaseGroupSchema';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const MOST = 100;

const FoundSchema = z.object({
  'release-groups': z.array(MusicBrainzReleaseGroupSchema.nullable().catch(null)).catch([]),
});

/**
 * Reads an artist's albums and EPs first out between two days, in one search rather than by paging
 * through everything they have ever put out, since only what is new is wanted.
 *
 * @param web - The way out to the web.
 * @param artistId - The artist's MusicBrainz id.
 * @param from - The first day, as `YYYY-MM-DD`.
 * @param to - The last day, as `YYYY-MM-DD`.
 * @returns The release groups, or none where MusicBrainz could not be asked.
 */
const readReleaseGroupsBetween = async (
  web: MusicWeb,
  artistId: string,
  from: string,
  to: string,
): Promise<MusicBrainzReleaseGroup[]> => {
  const query = `arid:${artistId} AND firstreleasedate:[${from} TO ${to}] AND (primarytype:album OR primarytype:ep)`;
  const read = FoundSchema.safeParse(
    await web.json(
      `https://musicbrainz.org/ws/2/release-group/?query=${encodeURIComponent(query)}&limit=${MOST.toString()}&fmt=json`,
    ),
  );

  return read.success
    ? read.data['release-groups'].flatMap((group) => (group === null ? [] : [group]))
    : [];
};

export { readReleaseGroupsBetween };
