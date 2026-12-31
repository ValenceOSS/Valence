import { z } from "zod";
import type { EditorsShelf } from "@ValenceContracts/schemas/MusicEditors";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import { appleImageAt } from "@ValenceServer/music/web/apple/appleImageAt";
import { appleShelvesIn } from "@ValenceServer/music/web/apple/appleShelvesIn";
import { chartOf } from "@ValenceServer/music/editors/chartOf";

const FEWEST = 4;

const COVER_EDGE = 600;

const PlaylistSchema = z.object({
  titleLinks: z.array(z.object({ title: z.string().min(1) })).min(1),
  subtitleLinks: z.array(z.object({ title: z.string() })).catch([]),
  artwork: z
    .object({ dictionary: z.object({ url: z.string() }) })
    .optional()
    .catch(undefined),
  contentDescriptor: z.object({
    kind: z.literal("playlist"),
    identifiers: z.object({ storeAdamID: z.string().min(1) }),
    url: z.string().url(),
  }),
});

const SERVICE = /apple|itunes|deezer/iu;

/**
 * Who made a playlist, as long as it is somebody other than the service it was read from.
 *
 * @param name - The curator the service names.
 * @returns The curator, or nothing where there is none or it is the service itself.
 */
const curatorOf = (name: string | undefined): string | null =>
  name === undefined || SERVICE.test(name) ? null : name;

/**
 * Reads the rows of playlists Apple Music's editors put on its browse page for a country, each
 * under its own heading — the season's among them as the seasons turn — leaving out any row with
 * too few playlists to make one.
 *
 * @param web - The way out to the web.
 * @param country - The country, as two letters.
 * @returns The rows, in the page's order.
 */
const readAppleEditorsShelves = async (web: MusicWeb, country: string): Promise<EditorsShelf[]> => {
  const page = await web.text(`https://music.apple.com/${country.toLowerCase()}/browse`);

  return page === null
    ? []
    : appleShelvesIn(page).flatMap((shelf) => {
        const playlists = shelf.items.flatMap((item) => {
          const read = PlaylistSchema.safeParse(item);

          if (!read.success) {
            return [];
          }

          const { titleLinks, subtitleLinks, artwork, contentDescriptor } = read.data;

          return [
            {
              id: `apple:${contentDescriptor.identifiers.storeAdamID}`,
              url: contentDescriptor.url,
              title: titleLinks[0]?.title ?? "",
              curator: curatorOf(subtitleLinks[0]?.title),
              coverUrl:
                artwork === undefined ? null : appleImageAt(artwork.dictionary.url, COVER_EDGE),
              source: "apple" as const,
              leadArtist: null,
              chart: chartOf(titleLinks[0]?.title ?? ""),
            },
          ];
        });

        return shelf.title === null || playlists.length < FEWEST
          ? []
          : [{ title: shelf.title, playlists }];
      });
};

export { readAppleEditorsShelves };
