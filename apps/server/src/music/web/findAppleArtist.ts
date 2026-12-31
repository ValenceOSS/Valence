import { z } from "zod";
import { webNameKey } from "@ValenceServer/music/web/webNameKey";
import { splitArtists } from "@ValenceServer/music/splitArtists";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const ArtistsSchema = z.object({
  results: z
    .array(
      z.object({
        artistId: z.number(),
        artistName: z.string().catch(""),
        artistLinkUrl: z.string().nullable().catch(null),
      }),
    )
    .catch([]),
});

type AppleArtist = {
  id: number;
  link: string | null;
};

/**
 * Finds an artist in the iTunes catalogue, which needs no key.
 *
 * The artist is only taken where the name found is the name asked for, so a cover band or a
 * karaoke label named after them is never mistaken for them; or, where asked and no act has the
 * whole of a joint credit such as "A & B" as its name, the artist credited first, from the same
 * search, since Apple lists the artists of a joint record one by one — but only where the search
 * lists at least two of those it credits, so a band named "A & the B" is not taken for A alone.
 *
 * @param web - The way out to the web.
 * @param name - The artist.
 * @param isFirstCreditedEnough - Whether the first artist of a joint credit will do.
 * @returns Their catalogue id and their Apple Music page, or nothing where they were not found.
 */
const findAppleArtist = async (
  web: MusicWeb,
  name: string,
  isFirstCreditedEnough = false,
): Promise<AppleArtist | null> => {
  const found = ArtistsSchema.safeParse(
    await web.json(
      `https://itunes.apple.com/search?term=${encodeURIComponent(name)}&entity=musicArtist&limit=5`,
    ),
  );
  const results = found.success ? found.data.results : [];
  const credited = splitArtists([name], "ampersandsAndCommas");
  const listed = (part: string) =>
    results.find((one) => webNameKey(one.artistName) === webNameKey(part));
  const isJoint = credited.length > 1 && credited.filter((part) => listed(part)).length > 1;
  const artist =
    listed(name) ?? (isFirstCreditedEnough && isJoint ? listed(credited[0] ?? name) : undefined);

  return artist === undefined ? null : { id: artist.artistId, link: artist.artistLinkUrl };
};

export type { AppleArtist };

export { findAppleArtist };
