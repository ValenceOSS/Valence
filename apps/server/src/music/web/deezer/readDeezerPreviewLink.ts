import { z } from "zod";
import { isDeezerPreview } from "@ValenceServer/music/web/deezer/isDeezerPreview";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const TrackSchema = z.object({ preview: z.string().catch("") });

/**
 * Asks Deezer for a fresh link to a track's short preview, since the links it lists expire.
 *
 * @param web - The way out to the web.
 * @param trackId - The track's Deezer id.
 * @returns The link, or nothing where Deezer has no preview of it or could not be asked.
 */
const readDeezerPreviewLink = async (web: MusicWeb, trackId: number): Promise<string | null> => {
  const read = TrackSchema.safeParse(
    await web.json(`https://api.deezer.com/track/${trackId.toString()}`),
  );

  return read.success && isDeezerPreview(read.data.preview) ? read.data.preview : null;
};

export { readDeezerPreviewLink };
