/* oxlint-disable valence/no-hard-coded-strings -- Audible's own field values and query terms, read by Audible rather than by people */
import { z } from "zod";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import type { AudibleBook } from "@ValenceServer/books/discover/AudibleBook";
import type { AudibleMarket } from "@ValenceServer/books/discover/audibleMarketOf";

const COVER_SIZE = "500";

const BOOKS = new Set(["SinglePartBook", "MultiPartBook"]);

const ADAPTATION = /\bdramati[sz]ed\b/iu;

const ORDERS = { relevance: "Relevance", bestSellers: "BestSellers" } as const;

type AudibleSearch = {
  market: AudibleMarket;
  title?: string;
  author?: string;
  narrator?: string;
  asins?: readonly string[];
  order?: keyof typeof ORDERS;
  limit?: number;
};

const NamedSchema = z.object({ name: z.string() });

const ProductsSchema = z.object({
  products: z
    .array(
      z
        .object({
          asin: z.string(),
          title: z.string(),
          authors: z.array(NamedSchema).catch([]),
          narrators: z.array(NamedSchema).catch([]),
          runtime_length_min: z.number().int().nullish(),
          format_type: z.string().nullish(),
          language: z.string().nullish(),
          release_date: z.string().nullish(),
          content_delivery_type: z.string().nullish(),
          series: z
            .array(
              z.object({ asin: z.string(), title: z.string(), sequence: z.string().nullish() }),
            )
            .nullish()
            .catch(null),
          product_images: z.record(z.string(), z.string()).nullish().catch(null),
          category_ladders: z
            .array(z.object({ ladder: z.array(z.object({ name: z.string() })).catch([]) }))
            .nullish()
            .catch(null),
        })
        .nullable()
        .catch(null),
    )
    .catch([]),
});

/**
 * Reads audiobooks from Audible's catalogue, which needs no key: those a search finds, by title,
 * author, narrator or Audible's own order such as its best sellers, or those named by their ids.
 * Only unabridged books in the store's own language are kept, and no dramatised adaptations, with who wrote and reads each, its series and place in
 * it, when it came out or comes out, how long it lasts and its cover.
 *
 * @param web - The way out to the web.
 * @param asked - What to look for: a title, author or narrator, or books by their ids, in what order
 * and how many.
 * @returns The books, in the catalogue's order.
 */
const readAudibleBooks = async (web: MusicWeb, asked: AudibleSearch): Promise<AudibleBook[]> => {
  const read = ProductsSchema.safeParse(
    await web.json(
      `https://${asked.market.host}/1.0/catalog/products?${new URLSearchParams({
        ...(asked.title === undefined ? {} : { title: asked.title }),
        ...(asked.author === undefined ? {} : { author: asked.author }),
        ...(asked.narrator === undefined ? {} : { narrator: asked.narrator }),
        ...(asked.asins === undefined ? {} : { asins: asked.asins.join(",") }),
        ...(asked.order === undefined ? {} : { products_sort_by: ORDERS[asked.order] }),
        ...(asked.limit === undefined ? {} : { num_results: asked.limit.toString() }),
        response_groups: "contributors,product_attrs,product_desc,media,series,category_ladders",
        image_sizes: COVER_SIZE,
      }).toString()}`,
    ),
  );

  return read.success
    ? read.data.products.flatMap((product) => {
        if (
          product === null ||
          product.format_type === "abridged" ||
          ADAPTATION.test(product.title) ||
          (product.content_delivery_type !== null &&
            product.content_delivery_type !== undefined &&
            !BOOKS.has(product.content_delivery_type)) ||
          (product.language !== null &&
            product.language !== undefined &&
            product.language.toLowerCase() !== asked.market.language)
        ) {
          return [];
        }

        const inSeries =
          product.series?.find((one) => (one.sequence ?? "").trim() !== "") ??
          product.series?.[0] ??
          null;

        return [
          {
            asin: product.asin,
            title: product.title,
            authors: product.authors.map((one) => one.name),
            narrators: product.narrators.map((one) => one.name),
            series:
              inSeries === null
                ? null
                : {
                    asin: inSeries.asin,
                    name: inSeries.title,
                    position:
                      (inSeries.sequence ?? "").trim() === "" ? null : (inSeries.sequence ?? null),
                  },
            releaseDate: product.release_date ?? null,
            runtimeMinutes:
              (product.runtime_length_min ?? 0) > 0 ? (product.runtime_length_min ?? null) : null,
            coverUrl: product.product_images?.[COVER_SIZE] ?? null,
            genres: [
              ...new Set(
                (product.category_ladders ?? []).flatMap((one) =>
                  one.ladder.slice(0, 2).map((rung) => rung.name),
                ),
              ),
            ],
          },
        ];
      })
    : [];
};

export type { AudibleSearch };

export { readAudibleBooks };
