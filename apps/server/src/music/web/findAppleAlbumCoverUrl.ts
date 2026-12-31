import type { ReleaseType } from "@ValenceContracts/schemas/MediaRequest";
import { appleArtworkAt } from "@ValenceServer/music/web/appleArtworkAt";
import { findAppleAlbum } from "@ValenceServer/music/web/findAppleAlbum";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const COVER_EDGE = 1200;

/**
 * Finds an album's cover in the iTunes catalogue, which needs no key, for an album MusicBrainz did
 * not know.
 *
 * The album is only taken where it is the artist's own, under the same title; see
 * `findAppleAlbum`.
 *
 * @param web - The way out to the web.
 * @param album - What the album is called, who it is by and, where known, what type of release.
 * @param appleArtistId - The artist's Apple id, where Apple has already said it.
 * @returns Where the cover is, or nothing where none was found.
 */
const findAppleAlbumCoverUrl = async (
  web: MusicWeb,
  album: { title: string; artistName: string; type?: ReleaseType | null },
  appleArtistId: string | null = null,
): Promise<string | null> => {
  const found = await findAppleAlbum(web, album, appleArtistId);

  return found?.artworkUrl === undefined || found.artworkUrl === null
    ? null
    : appleArtworkAt(found.artworkUrl, COVER_EDGE);
};

export { findAppleAlbumCoverUrl };
