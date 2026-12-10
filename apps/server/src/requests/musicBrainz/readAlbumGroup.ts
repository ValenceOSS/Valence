import { z } from 'zod';
import { MusicBrainzReleaseGroupSchema } from '@ValenceServer/requests/musicBrainz/MusicBrainzReleaseGroupSchema';
import { releaseFactsAddress } from '@ValenceServer/requests/musicBrainz/releaseFactsAddress';
import { releaseGroupAddress } from '@ValenceServer/requests/musicBrainz/releaseGroupAddress';
import type { MusicBrainzReleaseGroup } from '@ValenceServer/requests/musicBrainz/MusicBrainzReleaseGroupSchema';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const GroupSchema = MusicBrainzReleaseGroupSchema.extend({
  genres: z.array(z.object({ name: z.string(), count: z.number().catch(1) })).catch([]),
});

const ReleasesSchema = z.object({
  releases: z.array(z.object({ 'release-group': GroupSchema.nullable().catch(null) })).catch([]),
});

type AlbumGroup = MusicBrainzReleaseGroup & { genres: { name: string; count: number }[] };

/**
 * Reads what MusicBrainz says of an album — its title, type, first release, artist and genres —
 * out of the read of its releases that its label and formats come from anyway, each of which
 * carries the album itself, so a page asks MusicBrainz for it once rather than twice. An album
 * with no official release, or whose releases do not say who it is by, is read on its own; one
 * whose releases could not be read at all is not asked about again while MusicBrainz is refusing.
 *
 * @param web - The way out to the web.
 * @param releaseGroupId - The album's release group.
 * @returns The album, with its genres most voted for first, or null where MusicBrainz does not
 *   know it or could not be asked.
 */
const readAlbumGroup = async (
  web: Pick<MusicWeb, 'json'>,
  releaseGroupId: string,
): Promise<AlbumGroup | null> => {
  const answer = await web.json(releaseFactsAddress(releaseGroupId));

  if (answer === null) {
    return null;
  }

  const listed = ReleasesSchema.safeParse(answer);
  const group = listed.success ? (listed.data.releases[0]?.['release-group'] ?? null) : null;
  const found =
    group !== null && group['artist-credit'].length > 0
      ? group
      : GroupSchema.safeParse(await web.json(releaseGroupAddress(releaseGroupId))).data;

  return found === undefined
    ? null
    : { ...found, genres: found.genres.toSorted((one, other) => other.count - one.count) };
};

export type { AlbumGroup };

export { readAlbumGroup };
