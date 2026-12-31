/* oxlint-disable valence/no-hard-coded-strings -- Hardcover's own query language and role names, read by Hardcover rather than by people */
import { z } from "zod";
import { plainTextOf } from "@ValenceCore/functions/plainTextOf";
import { askHardcover } from "@ValenceServer/books/discover/askHardcover";
import type { AudiobookFound } from "@ValenceServer/books/matching/AudiobookFound";

const MOST_BOOKS = 8;

const MOST_GENRES = 5;

const AUDIO = 2;

const EDITION = `
  id
  title
  subtitle
  asin
  audio_seconds
  release_year
  publisher { name }
  language { language }
  image { url }
  contributions { contribution author { name } }
`;

const BOOK = `
  id
  title
  subtitle
  description
  release_year
  image { url }
  cached_tags
  contributions { contribution author { name } }
  featured_book_series { position series { name } }
`;

const ContributionsSchema = z
  .array(
    z.object({
      contribution: z.string().nullish(),
      author: z.object({ name: z.string() }).nullable().catch(null),
    }),
  )
  .catch([]);

const ImageSchema = z.object({ url: z.string().nullish() }).nullish().catch(null);

const EditionSchema = z.object({
  id: z.number().int(),
  title: z.string().nullish(),
  subtitle: z.string().nullish(),
  asin: z.string().nullish(),
  audio_seconds: z.number().nonnegative().nullish(),
  release_year: z.number().int().nullish(),
  publisher: z.object({ name: z.string().nullish() }).nullish().catch(null),
  language: z.object({ language: z.string() }).nullish().catch(null),
  image: ImageSchema,
  contributions: ContributionsSchema,
});

const BookSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  subtitle: z.string().nullish(),
  description: z.string().nullish(),
  release_year: z.number().int().nullish(),
  image: ImageSchema,
  cached_tags: z
    .object({ Genre: z.array(z.object({ tag: z.string() })).catch([]) })
    .partial()
    .nullish()
    .catch(null),
  contributions: ContributionsSchema,
  featured_book_series: z
    .object({
      position: z.number().nullish(),
      series: z.object({ name: z.string() }).nullish().catch(null),
    })
    .nullish()
    .catch(null),
});

const SearchSchema = z.object({
  data: z.object({ search: z.object({ ids: z.array(z.coerce.number().int()).catch([]) }) }),
});

const BooksSchema = z.object({
  data: z.object({
    books: z.array(BookSchema.extend({ editions: z.array(EditionSchema).catch([]) })).catch([]),
  }),
});

const EditionsSchema = z.object({
  data: z.object({
    editions: z.array(EditionSchema.extend({ book: BookSchema })).catch([]),
  }),
});

/**
 * Who a book or recording credits in a role: the writers where no role is named, as Hardcover keeps
 * them, or those it names as narrators.
 *
 * @param contributions - Who it credits.
 * @param role - Which role.
 * @returns Their names.
 */
const creditedAs = (
  contributions: z.infer<typeof ContributionsSchema>,
  role: "author" | "narrator",
): string[] =>
  contributions
    .filter((one) =>
      role === "narrator"
        ? one.contribution?.toLowerCase() === "narrator"
        : one.contribution === null ||
          one.contribution === undefined ||
          one.contribution.toLowerCase() === "author",
    )
    .flatMap((one) => (one.author === null ? [] : [one.author.name]));

/**
 * One of Hardcover's audio editions as a recording a book could be matched to, with what its book
 * says where the edition says nothing of its own.
 *
 * @param book - The book.
 * @param edition - Its audio edition.
 * @returns The recording.
 */
const foundOf = (
  book: z.infer<typeof BookSchema>,
  edition: z.infer<typeof EditionSchema>,
): AudiobookFound => {
  const series = book.featured_book_series?.series ?? null;
  const authors = creditedAs(edition.contributions, "author");

  return {
    source: "hardcover",
    id: edition.id.toString(),
    asin: edition.asin ?? null,
    title: edition.title ?? book.title,
    subtitle: edition.subtitle ?? book.subtitle ?? null,
    authors: authors.length > 0 ? authors : creditedAs(book.contributions, "author"),
    narrators: creditedAs(edition.contributions, "narrator"),
    series:
      series === null
        ? null
        : { name: series.name, position: book.featured_book_series?.position ?? null },
    year: edition.release_year ?? book.release_year ?? null,
    runtimeSeconds: edition.audio_seconds ?? null,
    language: edition.language?.language ?? null,
    publisher: edition.publisher?.name ?? null,
    coverUrl: edition.image?.url ?? book.image?.url ?? null,
    isAbridged: false,
    overview:
      book.description === null || book.description === undefined
        ? null
        : plainTextOf(book.description) || null,
    genres: (book.cached_tags?.Genre ?? []).map((one) => one.tag).slice(0, MOST_GENRES),
  };
};

/**
 * Looks for the audio editions Hardcover knows of a book, with the household's own key: one edition
 * named by its id, or those of the books a search finds. Each audio edition is its own recording,
 * with its narrators and length, so the one that was bought can be told from the rest. Nothing where
 * Hardcover could not be asked.
 *
 * @param fetcher - How to reach Hardcover.
 * @param key - The Hardcover API key.
 * @param ask - The edition's id, or what to search for.
 * @returns The recordings, best first.
 */
const readHardcoverMatches = async (
  fetcher: typeof fetch,
  key: string,
  ask: { query?: string; id?: string },
): Promise<AudiobookFound[]> => {
  if (ask.id !== undefined) {
    const id = Number.parseInt(ask.id, 10);

    if (!Number.isSafeInteger(id)) {
      return [];
    }

    const read = EditionsSchema.safeParse(
      await askHardcover(
        fetcher,
        key,
        `query Edition($id: Int!) { editions(where: {id: {_eq: $id}}) { ${EDITION} book { ${BOOK} } } }`,
        { id },
      ),
    );

    return read.success
      ? read.data.data.editions.map((edition) => foundOf(edition.book, edition))
      : [];
  }

  const query = ask.query?.trim() ?? "";

  if (query === "") {
    return [];
  }

  const searched = SearchSchema.safeParse(
    await askHardcover(
      fetcher,
      key,
      `query Search($query: String!, $count: Int!) { search(query: $query, query_type: "Book", per_page: $count, page: 1) { ids } }`,
      { query, count: MOST_BOOKS },
    ),
  );
  const ids = searched.success ? searched.data.data.search.ids : [];

  if (ids.length === 0) {
    return [];
  }

  const read = BooksSchema.safeParse(
    await askHardcover(
      fetcher,
      key,
      `query Books($ids: [Int!]) { books(where: {id: {_in: $ids}}) { ${BOOK} editions(where: {reading_format_id: {_eq: ${AUDIO.toString()}}}) { ${EDITION} } } }`,
      { ids },
    ),
  );

  if (!read.success) {
    return [];
  }

  const byId = new Map(read.data.data.books.map((book) => [book.id, book]));

  return ids.flatMap((id) => {
    const book = byId.get(id);

    return book === undefined ? [] : book.editions.map((edition) => foundOf(book, edition));
  });
};

export { readHardcoverMatches };
