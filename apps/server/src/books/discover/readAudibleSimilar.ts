/* oxlint-disable valence/no-hard-coded-strings -- Audible's own query terms, read by Audible rather than by people */
import { z } from "zod";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import { readAudibleBooks } from "@ValenceServer/books/discover/readAudibleBooks";
import type { AudibleBook } from "@ValenceServer/books/discover/AudibleBook";
import type { AudibleMarket } from "@ValenceServer/books/discover/audibleMarketOf";

const MOST_SIMILAR = 25;

const SimilarSchema = z.object({
  similar_products: z.array(z.object({ asin: z.string() })).catch([]),
});

/**
 * The audiobooks Audible finds most like one, from what its listeners go on to buy.
 *
 * @param web - The way out to the web.
 * @param market - Which of Audible's stores to ask.
 * @param asin - The book's Audible id.
 * @returns The books, most alike first.
 */
const readAudibleSimilar = async (
  web: MusicWeb,
  market: AudibleMarket,
  asin: string,
): Promise<AudibleBook[]> => {
  const read = SimilarSchema.safeParse(
    await web.json(
      `https://${market.host}/1.0/catalog/products/${encodeURIComponent(asin)}/sims?${new URLSearchParams(
        { similarity_type: "RawSimilarities", num_results: MOST_SIMILAR.toString() },
      ).toString()}`,
    ),
  );
  const asins = read.success ? read.data.similar_products.map((one) => one.asin) : [];

  return asins.length === 0 ? [] : readAudibleBooks(web, { market, asins });
};

export { readAudibleSimilar };
