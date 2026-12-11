/* oxlint-disable valence/no-hard-coded-strings -- a MusicBrainz search query */
import { z } from 'zod';
import { quotedForMusicBrainz } from '@ValenceServer/music/web/quotedForMusicBrainz';
import type { MusicCatalogueKind } from '@ValenceContracts/schemas/MediaRequest';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const SURE_ENOUGH = 90;

const FoundSchema = z.object({
  artists: z.array(z.object({ id: z.string().uuid(), score: z.number().catch(0) })).optional(),
  'release-groups': z
    .array(z.object({ id: z.string().uuid(), score: z.number().catch(0) }))
    .optional(),
});

/**
 * Finds an artist or an album in MusicBrainz by name, which is what a request is made by, taking
 * only a match MusicBrainz is sure of, since the wrong artist watched is worse than none.
 *
 * @param web - The way out to the web.
 * @param kind - Whether it is an artist or an album.
 * @param name - The artist's name, or the album's title.
 * @param artist - Who an album is by.
 * @returns Its MusicBrainz id — an album's release group — or null where it was not found surely.
 */
const findNamedOnMusicBrainz = async (
  web: MusicWeb,
  kind: MusicCatalogueKind,
  name: string,
  artist: string | null,
): Promise<string | null> => {
  const query =
    kind === 'artist' || artist === null
      ? `artist:${quotedForMusicBrainz(name)}`
      : `releasegroup:${quotedForMusicBrainz(name)} AND artist:${quotedForMusicBrainz(artist)}`;
  const found = FoundSchema.safeParse(
    await web.json(
      `https://musicbrainz.org/ws/2/${kind === 'artist' ? 'artist' : 'release-group'}/?query=${encodeURIComponent(query)}&fmt=json&limit=3`,
    ),
  );
  const hits = found.success
    ? ((kind === 'artist' ? found.data.artists : found.data['release-groups']) ?? [])
    : [];

  return hits.find((hit) => hit.score >= SURE_ENOUGH)?.id ?? null;
};

export { findNamedOnMusicBrainz };
