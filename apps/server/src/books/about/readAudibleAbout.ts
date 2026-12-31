/* oxlint-disable valence/no-hard-coded-strings -- Audible's and Audnexus's own hosts, field values and query terms, read by machines rather than by people */
import { z } from "zod";
import { plainTextOf } from "@ValenceCore/functions/plainTextOf";
import { audnexusRegionOf } from "@ValenceServer/books/matching/audnexusRegionOf";
import { titleWordsOf } from "@ValenceServer/books/matching/titleWordsOf";
import { includesTitle } from "@ValenceServer/books/about/includesTitle";
import type { AudibleMarket } from "@ValenceServer/books/discover/audibleMarketOf";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import type { UnstoodTitle } from "@ValenceServer/requests/catalogue/UnstoodTitle";
import type { BookAboutFound } from "@ValenceServer/books/about/BookAboutFound";

const COVER_SIZE = "500";

const MOST_SEARCHED = 10;

const MOST_SHOWN = 12;

const MOST_SUBJECTS = 8;

const BOOKS = new Set(["SinglePartBook", "MultiPartBook"]);

const GROUPS =
  "contributors,product_attrs,product_desc,product_extended_attrs,media,category_ladders,rating";

const ContributorSchema = z.object({ name: z.string(), asin: z.string().nullish() });

const ProductSchema = z.object({
  asin: z.string(),
  title: z.string(),
  authors: z.array(ContributorSchema).catch([]),
  publisher_name: z.string().nullish(),
  publisher_summary: z.string().nullish(),
  merchandising_summary: z.string().nullish(),
  language: z.string().nullish(),
  release_date: z.string().nullish(),
  content_delivery_type: z.string().nullish(),
  product_images: z.record(z.string(), z.string()).nullish().catch(null),
  category_ladders: z
    .array(z.object({ ladder: z.array(z.object({ name: z.string() })).catch([]) }))
    .nullish()
    .catch(null),
  rating: z
    .object({
      overall_distribution: z
        .object({
          display_average_rating: z.union([z.string(), z.number()]).nullish(),
          num_ratings: z.number().int().nonnegative().nullish(),
        })
        .nullish(),
    })
    .nullish()
    .catch(null),
});

type Product = z.infer<typeof ProductSchema>;

const ProductsSchema = z.object({
  products: z.array(ProductSchema.nullable().catch(null)).catch([]),
});

const OneSchema = z.object({ product: ProductSchema.nullable().catch(null) });

const SimilarSchema = z.object({
  similar_products: z.array(ProductSchema.nullable().catch(null)).catch([]),
});

const AuthorSchema = z.object({
  name: z.string(),
  description: z.string().nullish(),
  image: z.string().nullish(),
});

/**
 * The books among what Audible gave, leaving out podcasts and the like, and anything it could not
 * read.
 *
 * @param products - What Audible gave.
 * @returns The books.
 */
const booksIn = (products: readonly (Product | null)[]): Product[] =>
  products
    .filter((product) => product !== null)
    .filter(
      (product) =>
        product.content_delivery_type === null ||
        product.content_delivery_type === undefined ||
        BOOKS.has(product.content_delivery_type),
    );

/**
 * One of Audible's books as a title a row of books shows, named by its ASIN so asking for it can
 * find it again.
 *
 * @param product - The book.
 * @returns The title.
 */
const titleOf = (product: Product): UnstoodTitle => {
  const year = Number.parseInt(product.release_date?.slice(0, 4) ?? "", 10);

  return {
    kind: "book",
    id: `asin:${product.asin}`,
    title: product.title,
    subtitle: product.authors[0]?.name ?? null,
    year: Number.isNaN(year) ? null : year,
    overview: null,
    posterUrl: product.product_images?.[COVER_SIZE] ?? null,
  };
};

/**
 * Each book only once, by the words of its title, so the same book in several editions shows once.
 *
 * @param products - The books.
 * @returns Them, the first of each kept.
 */
const onceEach = (products: readonly Product[]): Product[] =>
  products.filter(
    (product, at) =>
      products.findIndex((other) => titleWordsOf(other.title) === titleWordsOf(product.title)) ===
      at,
  );

/**
 * What Audible knows of a book, in the household's own store and with no key: found by the ASIN it
 * was matched to, or else by its title and author, taking only a recording whose title is the
 * book's. It gives the description, genres, publisher, language and listeners' rating; who wrote it,
 * with their life as Audnexus tells it; their other books; and the books Audible says listeners of
 * this one also took — those two only in the book's own language, each book once. Nothing where Audible does not have the book.
 *
 * @param web - The way out to the web.
 * @param market - The Audible store to ask.
 * @param ask - The ASIN where one is known, and the title and author.
 * @returns What it knows, or nothing.
 */
const readAudibleAbout = async (
  web: MusicWeb,
  market: AudibleMarket,
  ask: { asin: string | null; title: string; author: string | null },
): Promise<BookAboutFound | null> => {
  const base = `https://${market.host}/1.0/catalog/products`;
  const common = { response_groups: GROUPS, image_sizes: COVER_SIZE };
  const byAsin =
    ask.asin === null
      ? null
      : OneSchema.safeParse(
          await web.json(
            `${base}/${encodeURIComponent(ask.asin)}?${new URLSearchParams(common).toString()}`,
          ),
        ).data?.product;
  const searched =
    byAsin !== null && byAsin !== undefined
      ? []
      : booksIn(
          ProductsSchema.safeParse(
            await web.json(
              `${base}?${new URLSearchParams({
                ...common,
                title: ask.title,
                ...(ask.author === null ? {} : { author: ask.author }),
                num_results: MOST_SEARCHED.toString(),
                products_sort_by: "Relevance",
              }).toString()}`,
            ),
          ).data?.products ?? [],
        );
  const product =
    byAsin ?? searched.find((one) => titleWordsOf(one.title) === titleWordsOf(ask.title)) ?? null;

  if (product === null) {
    return null;
  }

  const writer = product.authors[0] ?? null;
  const readAuthor = async () =>
    writer?.asin === null || writer?.asin === undefined
      ? null
      : (AuthorSchema.safeParse(
          await web.json(
            `https://api.audnex.us/authors/${encodeURIComponent(writer.asin)}?${new URLSearchParams({ region: audnexusRegionOf(market) }).toString()}`,
          ),
        ).data ?? null);
  const readByAuthor = async () =>
    writer === null
      ? []
      : booksIn(
          ProductsSchema.safeParse(
            await web.json(
              `${base}?${new URLSearchParams({
                ...common,
                author: writer.name,
                num_results: (MOST_SHOWN * 2).toString(),
                products_sort_by: "Relevance",
              }).toString()}`,
            ),
          ).data?.products ?? [],
        );
  const readAlike = async () =>
    booksIn(
      SimilarSchema.safeParse(
        await web.json(
          `${base}/${encodeURIComponent(product.asin)}/sims?${new URLSearchParams({
            ...common,
            similarity_type: "RawSimilarities",
            num_results: MOST_SHOWN.toString(),
          }).toString()}`,
        ),
      ).data?.similar_products ?? [],
    );
  const [author, byAuthor, alike] = await Promise.all([readAuthor(), readByAuthor(), readAlike()]);
  const isSameLanguage = (one: Product) =>
    product.language === null ||
    product.language === undefined ||
    one.language === null ||
    one.language === undefined ||
    one.language === product.language;
  const summary = product.publisher_summary ?? product.merchandising_summary ?? null;
  const distribution = product.rating?.overall_distribution;
  const average = Number(distribution?.display_average_rating ?? Number.NaN);
  const ratings = distribution?.num_ratings ?? 0;

  return {
    source: "audible",
    openLibraryId: null,
    overview: summary === null ? null : plainTextOf(summary) || null,
    subjects: [
      ...new Set(
        (product.category_ladders ?? []).flatMap((one) => one.ladder.map((step) => step.name)),
      ),
    ].slice(0, MOST_SUBJECTS),
    firstPublished: null,
    pages: null,
    publishers:
      product.publisher_name === null || product.publisher_name === undefined
        ? []
        : [product.publisher_name],
    languages:
      product.language === null || product.language === undefined
        ? []
        : [`${product.language.charAt(0).toUpperCase()}${product.language.slice(1)}`],
    editions: null,
    rating:
      ratings > 0 && Number.isFinite(average) && average >= 0 && average <= 5
        ? { average, count: ratings }
        : null,
    readers: null,
    author:
      writer === null
        ? null
        : {
            name: author?.name ?? writer.name,
            bio:
              author?.description === null || author?.description === undefined
                ? null
                : plainTextOf(author.description) || null,
            photoUrl: author?.image ?? null,
            born: null,
            died: null,
            workCount: null,
          },
    byAuthor: onceEach(
      byAuthor.filter(
        (one) =>
          !includesTitle(one.title, product.title) &&
          isSameLanguage(one) &&
          one.authors.some((who) => who.name === writer?.name),
      ),
    )
      .slice(0, MOST_SHOWN)
      .map(titleOf),
    alike: onceEach(
      alike.filter((one) => !includesTitle(one.title, product.title) && isSameLanguage(one)),
    )
      .slice(0, MOST_SHOWN)
      .map(titleOf),
  };
};

export { readAudibleAbout };
