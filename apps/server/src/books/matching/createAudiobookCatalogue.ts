import { audibleMarketOf } from "@ValenceServer/books/discover/audibleMarketOf";
import { readAudibleMatches } from "@ValenceServer/books/matching/readAudibleMatches";
import { readAudnexusChapters } from "@ValenceServer/books/matching/readAudnexusChapters";
import { readHardcoverMatches } from "@ValenceServer/books/matching/readHardcoverMatches";
import type { AudiobookSource } from "@ValenceContracts/schemas/AudiobookMatch";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import type { AudiobookCatalogue } from "@ValenceServer/books/matching/AudiobookCatalogue";

/**
 * The catalogues an audiobook can be matched against: Audible, in the household's own store, which
 * needs no key, and Hardcover where the household has given its key. A search of Audible by title
 * and author that finds nothing is tried again as any words, as its own search box takes them, since
 * the title search wants the title near enough exact. Hardcover is searched by the title alone,
 * which it ranks far better than title and author together, the author being weighed after. Chapter lists come from
 * Audnexus for any recording with an ASIN, whichever catalogue found it.
 *
 * @param web - The way out to the web for Audible, Audnexus and covers.
 * @param fetcher - How to reach Hardcover.
 * @param readSettings - The server's country, which picks the Audible store, and its Hardcover key.
 * @returns The catalogues.
 */
const createAudiobookCatalogue = (
  web: MusicWeb,
  fetcher: typeof fetch,
  readSettings: () => Promise<{ region: string; hardcoverKey: string }>,
): AudiobookCatalogue => ({
  sources: async () => {
    const { hardcoverKey } = await readSettings();

    return hardcoverKey === "" ? ["audible"] : ["audible", "hardcover"];
  },

  search: async (source: AudiobookSource, ask) => {
    const { region, hardcoverKey } = await readSettings();

    if (source === "hardcover") {
      return hardcoverKey === ""
        ? []
        : readHardcoverMatches(fetcher, hardcoverKey, {
            query: ask.keywords ?? ask.title ?? ask.author ?? "",
          });
    }

    const market = audibleMarketOf(region);
    const found = await readAudibleMatches(web, market, ask);
    const words = [ask.title, ask.author, ask.narrator].filter((part) => part !== undefined);

    return found.length > 0 ||
      ask.asin !== undefined ||
      ask.keywords !== undefined ||
      words.length === 0
      ? found
      : readAudibleMatches(web, market, { keywords: words.join(" ") });
  },

  find: async (source, id) => {
    const { region, hardcoverKey } = await readSettings();
    const found =
      source === "hardcover"
        ? hardcoverKey === ""
          ? []
          : await readHardcoverMatches(fetcher, hardcoverKey, { id })
        : await readAudibleMatches(web, audibleMarketOf(region), { asin: id });

    return found[0] ?? null;
  },

  chapters: async (asin) => {
    const { region } = await readSettings();

    return readAudnexusChapters(web, asin, audibleMarketOf(region));
  },

  picture: (url) => web.bytes(url),
});

export { createAudiobookCatalogue };
