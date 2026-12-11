import { z } from 'zod';
import { findNamedOnMusicBrainz } from '@ValenceServer/requests/musicBrainz/findNamedOnMusicBrainz';
import type { MusicCatalogueKind } from '@ValenceContracts/schemas/MediaRequest';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const DeezerAlbumSchema = z.object({ title: z.string(), artist: z.object({ name: z.string() }) });

const DeezerArtistSchema = z.object({ name: z.string() });

/**
 * Finds a Deezer album or artist in MusicBrainz, which is what a request is made by: Deezer is asked
 * what it is called, then MusicBrainz is searched for it by name — an album by its title and
 * artist — and only a match MusicBrainz is sure of is taken.
 *
 * @param web - The way out to the web.
 * @param kind - Whether it is an artist or an album.
 * @param deezerId - Its Deezer id.
 * @returns Its MusicBrainz id — an album's release group — or null where it was not found surely.
 */
const findOnMusicBrainz = async (
  web: MusicWeb,
  kind: MusicCatalogueKind,
  deezerId: number,
): Promise<string | null> => {
  const described = await web.json(
    `https://api.deezer.com/${kind === 'artist' ? 'artist' : 'album'}/${deezerId.toString()}`,
  );

  if (kind === 'artist') {
    const artist = DeezerArtistSchema.safeParse(described);

    return artist.success ? findNamedOnMusicBrainz(web, 'artist', artist.data.name, null) : null;
  }

  const album = DeezerAlbumSchema.safeParse(described);

  return album.success
    ? findNamedOnMusicBrainz(web, kind, album.data.title, album.data.artist.name)
    : null;
};

export { findOnMusicBrainz };
