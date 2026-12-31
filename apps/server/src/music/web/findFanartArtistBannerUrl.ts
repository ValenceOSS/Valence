import { z } from "zod";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const ArtistSchema = z.object({
  artistbackground: z
    .array(
      z.object({ url: z.string().url(), likes: z.coerce.number().int().nonnegative().catch(0) }),
    )
    .catch([])
    .default([]),
});

/**
 * Finds the widest picture fanart.tv has of an artist, the most liked first, for the banner across
 * the top of their page.
 *
 * @param web - How to reach fanart.tv.
 * @param key - The fanart.tv key an administrator gave; with none, nothing is asked.
 * @param musicbrainzId - The artist's MusicBrainz identifier, which fanart.tv knows artists by.
 * @returns The picture's address, or nothing.
 */
const findFanartArtistBannerUrl = async (
  web: MusicWeb,
  key: string,
  musicbrainzId: string | null,
): Promise<string | null> => {
  if (key.trim() === "" || musicbrainzId === null || musicbrainzId === "") {
    return null;
  }

  const read = ArtistSchema.safeParse(
    await web.json(
      `https://webservice.fanart.tv/v3/music/${encodeURIComponent(musicbrainzId)}?api_key=${encodeURIComponent(key.trim())}`,
    ),
  );

  if (!read.success) {
    return null;
  }

  const [best] = [...read.data.artistbackground].sort((one, other) => other.likes - one.likes);

  return best?.url ?? null;
};

export { findFanartArtistBannerUrl };
