/* oxlint-disable valence/no-hard-coded-strings -- Audible's own field values and query terms, read by Audible rather than by people */
import { z } from "zod";
import { plainTextOf } from "@ValenceCore/functions/plainTextOf";
import type { AudibleMarket } from "@ValenceServer/books/discover/audibleMarketOf";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import type { AudiobookFound } from "@ValenceServer/books/matching/AudiobookFound";

const COVER_SIZE = "500";

const MOST_RESULTS = 15;

const MOST_GENRES = 5;

const BOOKS = new Set(["SinglePartBook", "MultiPartBook"]);

const GROUPS =
  "contributors,product_attrs,product_desc,product_extended_attrs,media,series,category_ladders";

const NamedSchema = z.object({ name: z.string() });

const ProductSchema = z.object({
  asin: z.string(),
  title: z.string(),
  subtitle: z.string().nullish(),
  authors: z.array(NamedSchema).catch([]),
  narrators: z.array(NamedSchema).catch([]),
  publisher_name: z.string().nullish(),
  publisher_summary: z.string().nullish(),
  merchandising_summary: z.string().nullish(),
  language: z.string().nullish(),
  release_date: z.string().nullish(),
  runtime_length_min: z.number().nonnegative().nullish(),
  format_type: z.string().nullish(),
  content_delivery_type: z.string().nullish(),
  series: z
    .array(z.object({ title: z.string(), sequence: z.string().nullish() }))
    .nullish()
    .catch(null),
  product_images: z.record(z.string(), z.string()).nullish().catch(null),
  category_ladders: z
    .array(z.object({ ladder: z.array(NamedSchema).catch([]) }))
    .nullish()
    .catch(null),
});

const ProductsSchema = z.object({
  products: z.array(ProductSchema.nullable().catch(null)).catch([]),
});

const OneSchema = z.object({ product: ProductSchema.nullable().catch(null) });

type AudibleAsk = {
  title?: string;
  author?: string;
  narrator?: string;
  keywords?: string;
  asin?: string;
};

/**
 * A language as a person reads it, from Audible's lower-case English name for it.
 *
 * @param language - What Audible calls it.
 * @returns It with a capital, or nothing.
 */
const languageOf = (language: string | null | undefined): string | null =>
  language === null || language === undefined || language.trim() === ""
    ? null
    : `${language.charAt(0).toUpperCase()}${language.slice(1)}`;

/**
 * One of Audible's products as a recording a book could be matched to.
 *
 * @param product - What Audible gave.
 * @returns The recording.
 */
const foundOf = (product: z.infer<typeof ProductSchema>): AudiobookFound => {
  const series = product.series?.[0] ?? null;
  const position =
    series?.sequence === null || series?.sequence === undefined
      ? null
      : Number.parseFloat(series.sequence);
  const year =
    product.release_date === null || product.release_date === undefined
      ? null
      : Number.parseInt(product.release_date.slice(0, 4), 10);
  const summary = product.publisher_summary ?? product.merchandising_summary ?? null;
  const genres = [
    ...new Set(
      (product.category_ladders ?? []).flatMap((one) => one.ladder.map((step) => step.name)),
    ),
  ].slice(0, MOST_GENRES);

  return {
    source: "audible",
    id: product.asin,
    asin: product.asin,
    title: product.title,
    subtitle: product.subtitle?.trim() === "" ? null : (product.subtitle ?? null),
    authors: product.authors.map((one) => one.name),
    narrators: product.narrators.map((one) => one.name),
    series:
      series === null
        ? null
        : {
            name: series.title,
            position: position === null || Number.isNaN(position) ? null : position,
          },
    year: year === null || Number.isNaN(year) ? null : year,
    runtimeSeconds:
      product.runtime_length_min === null || product.runtime_length_min === undefined
        ? null
        : product.runtime_length_min * 60,
    language: languageOf(product.language),
    publisher: product.publisher_name ?? null,
    coverUrl: product.product_images?.[COVER_SIZE] ?? null,
    isAbridged: product.format_type === "abridged",
    overview: summary === null ? null : plainTextOf(summary) || null,
    genres,
  };
};

/**
 * Looks for the recordings Audible sells of a book, in the household's own store and with no key:
 * one named by its ASIN, or those a search by title, author and narrator, or by any words, finds. Every recording is
 * kept — abridged ones marked as such, other narrations each on their own — since the point is to
 * find the one that was bought, but nothing that is not a book, such as a podcast.
 *
 * @param web - The way out to the web.
 * @param market - The Audible store to ask.
 * @param ask - The ASIN, or what to search by.
 * @returns The recordings, best first, or nothing where Audible did not answer.
 */
const readAudibleMatches = async (
  web: MusicWeb,
  market: AudibleMarket,
  ask: AudibleAsk,
): Promise<AudiobookFound[]> => {
  const base = `https://${market.host}/1.0/catalog/products`;
  const common = { response_groups: GROUPS, image_sizes: COVER_SIZE };

  if (ask.asin !== undefined && ask.asin.trim() !== "") {
    const one = OneSchema.safeParse(
      await web.json(
        `${base}/${encodeURIComponent(ask.asin.trim())}?${new URLSearchParams(common).toString()}`,
      ),
    );

    return one.success && one.data.product !== null ? [foundOf(one.data.product)] : [];
  }

  const query = Object.fromEntries(
    (["title", "author", "narrator", "keywords"] as const)
      .map((key) => [key, ask[key]?.trim() ?? ""] as const)
      .filter(([, value]) => value !== ""),
  );

  if (Object.keys(query).length === 0) {
    return [];
  }

  const found = ProductsSchema.safeParse(
    await web.json(
      `${base}?${new URLSearchParams({
        ...query,
        ...common,
        num_results: MOST_RESULTS.toString(),
        products_sort_by: "Relevance",
      }).toString()}`,
    ),
  );

  return found.success
    ? found.data.products
        .filter((product) => product !== null)
        .filter(
          (product) =>
            product.content_delivery_type === null ||
            product.content_delivery_type === undefined ||
            BOOKS.has(product.content_delivery_type),
        )
        .map(foundOf)
    : [];
};

export type { AudibleAsk };

export { readAudibleMatches };
