/* oxlint-disable valence/no-hard-coded-strings -- Hardcover's own query language, read by Hardcover rather than by people */
import { z } from "zod";
import { plainTextOf } from "@ValenceCore/functions/plainTextOf";
import { askHardcover } from "@ValenceServer/books/discover/askHardcover";
import { titleWordsOf } from "@ValenceServer/books/matching/titleWordsOf";
import { includesTitle } from "@ValenceServer/books/about/includesTitle";
import type { UnstoodTitle } from "@ValenceServer/requests/catalogue/UnstoodTitle";
import type { BookAboutFound } from "@ValenceServer/books/about/BookAboutFound";

const MOST_SEARCHED = 8;

const MOST_SHOWN = 12;

const MOST_SUBJECTS = 8;

const BOOK = `
  id
  title
  description
  rating
  ratings_count
  release_year
  pages
  cached_tags
  contributions {
    contribution
    author { id name bio born_year death_year books_count image { url } }
  }
`;

const ImageSchema = z.object({ url: z.string().nullish() }).nullish().catch(null);

const BookSchema = z.object({
  id: z.number().int(),
  title: z.string().nullish(),
  description: z.string().nullish(),
  rating: z.coerce.number().min(0).max(5).nullish().catch(null),
  ratings_count: z.number().int().nonnegative().nullish(),
  release_year: z.number().int().nullish(),
  pages: z.number().int().positive().nullish().catch(null),
  cached_tags: z
    .object({ Genre: z.array(z.object({ tag: z.string() })).catch([]) })
    .partial()
    .nullish()
    .catch(null),
  contributions: z
    .array(
      z.object({
        contribution: z.string().nullish(),
        author: z
          .object({
            id: z.number().int(),
            name: z.string(),
            bio: z.string().nullish(),
            born_year: z.number().int().nullish(),
            death_year: z.number().int().nullish(),
            books_count: z.number().int().nonnegative().nullish(),
            image: ImageSchema,
          })
          .nullable()
          .catch(null),
      }),
    )
    .catch([]),
});

const SearchSchema = z.object({
  data: z.object({
    search: z.object({
      results: z
        .object({
          hits: z
            .array(
              z.object({
                document: z.object({
                  id: z.coerce.number().int(),
                  title: z.string().catch(""),
                  author_names: z.array(z.string()).catch([]),
                }),
              }),
            )
            .catch([]),
        })
        .nullable()
        .catch(null),
    }),
  }),
});

/**
 * Whether a book's title is the one wanted, allowing it the longer form a catalogue sometimes gives,
 * as "The Hobbit, or There and Back Again" for "The Hobbit".
 *
 * @param title - The catalogue's title.
 * @param wanted - The wanted title's words.
 * @returns Whether it is that title.
 */
const isTitled = (title: string, wanted: string): boolean => {
  const words = titleWordsOf(title);

  return words === wanted || words.startsWith(`${wanted} `);
};

/**
 * Whether somebody is among a book's authors, by their surname, so "J. R. R. Tolkien" is found as
 * "J.R.R. Tolkien" is.
 *
 * @param authors - The book's authors.
 * @param author - Who is wanted, or nobody in particular.
 * @returns Whether they are there.
 */
const isWrittenBy = (authors: readonly string[], author: string | null): boolean => {
  const surname =
    author
      ?.toLowerCase()
      .split(/\s+/u)
      .at(-1)
      ?.replace(/[^\p{L}]/gu, "") ?? "";

  return (
    surname === "" ||
    authors.some((one) =>
      one
        .toLowerCase()
        .replace(/[^\p{L}\s]/gu, " ")
        .split(/\s+/u)
        .includes(surname),
    )
  );
};

const BooksSchema = z.object({
  data: z.object({ books: z.array(BookSchema.nullable().catch(null)).catch([]) }),
});

const ByAuthorSchema = z.object({
  data: z.object({
    books: z
      .array(
        z
          .object({
            id: z.number().int(),
            title: z.string(),
            release_year: z.number().int().nullish(),
            image: ImageSchema,
          })
          .nullable()
          .catch(null),
      )
      .catch([]),
  }),
});

/**
 * What Hardcover knows of a book, with the household's key: searched for by its title alone, which
 * Hardcover ranks better than title and author together, and taken from the first result by that
 * author whose title is the book's, or its longer form. It gives the description, genres, pages, the year it came out and
 * readers' rating; who wrote it, with their life, years and how many books they wrote; and their
 * other books, most read first, each named by its Hardcover id so asking for it can find it again.
 * Hardcover says nothing of books like one, so that row is left empty. Nothing where Hardcover does
 * not have the book.
 *
 * @param fetcher - How to reach Hardcover.
 * @param key - The household's Hardcover key.
 * @param ask - The book's title and author.
 * @returns What it knows, or nothing.
 */
const readHardcoverAbout = async (
  fetcher: typeof fetch,
  key: string,
  ask: { title: string; author: string | null },
): Promise<BookAboutFound | null> => {
  const wanted = titleWordsOf(ask.title);
  const hits =
    SearchSchema.safeParse(
      await askHardcover(
        fetcher,
        key,
        `query Search($query: String!, $count: Int!) { search(query: $query, query_type: "Book", per_page: $count, page: 1) { results } }`,
        { query: ask.title, count: MOST_SEARCHED },
      ),
    ).data?.data.search.results?.hits ?? [];
  const chosen = hits.find(
    (hit) =>
      isTitled(hit.document.title, wanted) && isWrittenBy(hit.document.author_names, ask.author),
  );

  if (chosen === undefined) {
    return null;
  }

  const read = BooksSchema.safeParse(
    await askHardcover(
      fetcher,
      key,
      `query Books($ids: [Int!]) { books(where: {id: {_in: $ids}}) { ${BOOK} } }`,
      { ids: [chosen.document.id] },
    ),
  );
  const book = read.data?.data.books.find((one) => one !== null) ?? null;

  if (book === null) {
    return null;
  }

  const writer =
    book.contributions.find(
      (one) =>
        one.author !== null &&
        ((one.contribution ?? null) === null || one.contribution?.toLowerCase() === "author"),
    )?.author ?? null;
  const others =
    writer === null
      ? []
      : (ByAuthorSchema.safeParse(
          await askHardcover(
            fetcher,
            key,
            `query ByAuthor($author: Int!, $book: Int!, $count: Int!) { books(where: {contributions: {author_id: {_eq: $author}}, id: {_neq: $book}}, order_by: {users_count: desc}, limit: $count) { id title release_year image { url } } }`,
            { author: writer.id, book: book.id, count: MOST_SHOWN * 2 },
          ),
        ).data?.data.books ?? []);
  const byAuthor: UnstoodTitle[] = others
    .filter((one) => one !== null)
    .filter(
      (one, at, all) =>
        !includesTitle(one.title, ask.title) &&
        all.findIndex((other) => titleWordsOf(other.title) === titleWordsOf(one.title)) === at,
    )
    .slice(0, MOST_SHOWN)
    .map((one) => ({
      kind: "book",
      id: `hardcover:${one.id.toString()}`,
      title: one.title,
      subtitle: writer?.name ?? null,
      year: one.release_year ?? null,
      overview: null,
      posterUrl: one.image?.url ?? null,
    }));
  const ratings = book.ratings_count ?? 0;

  return {
    source: "hardcover",
    openLibraryId: null,
    overview:
      book.description === null || book.description === undefined
        ? null
        : plainTextOf(book.description) || null,
    subjects: (book.cached_tags?.Genre ?? []).map((one) => one.tag).slice(0, MOST_SUBJECTS),
    firstPublished: book.release_year ?? null,
    pages: book.pages ?? null,
    publishers: [],
    languages: [],
    editions: null,
    rating:
      ratings > 0 && book.rating !== null && book.rating !== undefined
        ? { average: book.rating, count: ratings }
        : null,
    readers: null,
    author:
      writer === null
        ? null
        : {
            name: writer.name,
            bio:
              writer.bio === null || writer.bio === undefined
                ? null
                : plainTextOf(writer.bio) || null,
            photoUrl: writer.image?.url ?? null,
            born: writer.born_year?.toString() ?? null,
            died: writer.death_year?.toString() ?? null,
            workCount: writer.books_count ?? null,
          },
    byAuthor,
    alike: [],
  };
};

export { readHardcoverAbout };
