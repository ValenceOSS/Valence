/* oxlint-disable valence/no-hard-coded-strings -- Audible's own field values and query terms, read by Audible rather than by people */
import { z } from "zod";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import { readAudibleBooks } from "@ValenceServer/books/discover/readAudibleBooks";
import type { AudibleBook } from "@ValenceServer/books/discover/AudibleBook";
import type { AudibleMarket } from "@ValenceServer/books/discover/audibleMarketOf";

const AT_ONCE = 50;

const SeriesSchema = z.object({
  product: z.object({
    title: z.string().catch(""),
    relationships: z
      .array(
        z.object({
          asin: z.string(),
          relationship_to_product: z.string().nullish(),
          sequence: z.string().nullish(),
        }),
      )
      .catch([]),
  }),
});

/**
 * Every book of a series Audible sells, in order, each with its place in the series. A book sold in
 * several editions is kept once, the first Audible lists for its place.
 *
 * @param web - The way out to the web.
 * @param market - Which of Audible's stores to ask.
 * @param seriesAsin - The series' Audible id.
 * @returns The books in order, or none where Audible does not know the series.
 */
const readAudibleSeriesBooks = async (
  web: MusicWeb,
  market: AudibleMarket,
  seriesAsin: string,
): Promise<AudibleBook[]> => {
  const series = SeriesSchema.safeParse(
    await web.json(
      `https://${market.host}/1.0/catalog/products/${encodeURIComponent(seriesAsin)}?response_groups=relationships,product_desc`,
    ),
  );

  if (!series.success) {
    return [];
  }

  const members = series.data.product.relationships.filter(
    (one) => one.relationship_to_product === "child",
  );
  const books: AudibleBook[] = [];

  for (let at = 0; at < members.length; at += AT_ONCE) {
    books.push(
      ...(await readAudibleBooks(web, {
        market,
        asins: members.slice(at, at + AT_ONCE).map((one) => one.asin),
      })),
    );
  }

  const placed = new Map<string, AudibleBook>();

  for (const member of members) {
    const found = books.find((one) => one.asin === member.asin);
    const position = (member.sequence ?? "").trim() === "" ? null : (member.sequence ?? null);
    const key = position ?? `title:${found?.title.toLowerCase() ?? member.asin}`;

    if (found !== undefined && !placed.has(key)) {
      placed.set(key, {
        ...found,
        series: { asin: seriesAsin, name: series.data.product.title, position },
      });
    }
  }

  return [...placed.values()].toSorted(
    (one, other) =>
      Number(one.series?.position ?? Infinity) - Number(other.series?.position ?? Infinity),
  );
};

export { readAudibleSeriesBooks };
