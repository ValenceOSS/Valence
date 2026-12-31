import { appleArtworkAt } from "@ValenceServer/music/web/appleArtworkAt";
import { findAppleArtist } from "@ValenceServer/music/web/findAppleArtist";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const PICTURE_EDGE = 1200;

/**
 * Finds an artist's photograph on their public Apple Music page, which needs no key: the picture the
 * page offers to anything that shares it.
 *
 * Only an artist picture is taken. A page without one offers Apple Music's own artwork instead, and
 * that is nobody's face.
 *
 * @param web - The way out to the web.
 * @param name - The artist.
 * @param appleArtistId - Their Apple Music id, where it is known already, which goes straight to
 *   their page rather than finding them by name first.
 * @returns Where their photograph is, or nothing where none was found.
 */
const findAppleArtistPictureUrl = async (
  web: MusicWeb,
  name: string,
  appleArtistId: string | null = null,
): Promise<string | null> => {
  const link =
    appleArtistId === null
      ? ((await findAppleArtist(web, name))?.link ?? null)
      : `https://music.apple.com/us/artist/${encodeURIComponent(appleArtistId)}`;

  if (link === null) {
    return null;
  }

  const page = await web.text(link);
  const shared =
    page === null
      ? null
      : (/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/.exec(page)?.[1] ??
        /<meta[^>]+content="([^"]+)"[^>]+property="og:image"/.exec(page)?.[1] ??
        null);

  return shared === null || !shared.includes("/image/thumb/AMCArtistImages")
    ? null
    : appleArtworkAt(shared, PICTURE_EDGE);
};

export { findAppleArtistPictureUrl };
