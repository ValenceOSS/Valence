/* oxlint-disable valence/no-hard-coded-strings -- Hardcover's own query language, read by Hardcover rather than by people */
import { z } from 'zod';
import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';

const HARDCOVER = 'https://api.hardcover.app/v1/graphql';

const TRENDING = 40;

const WINDOW_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

const TrendingSchema = z.object({
  data: z.object({ books_trending: z.object({ ids: z.array(z.number().int()) }) }),
});

const BooksSchema = z.object({
  data: z.object({
    books: z.array(
      z.object({
        id: z.number().int(),
        title: z.string(),
        contributions: z
          .array(z.object({ author: z.object({ name: z.string() }).nullable().catch(null) }))
          .catch([]),
      }),
    ),
  }),
});

/**
 * The books Hardcover's readers are tracking most this month, by title and first author, most
 * tracked first. Hardcover counts readers rather than sales, so this says what people are reading
 * rather than what a shop is pushing. Nothing where Hardcover could not be asked.
 *
 * @param fetcher - How to reach Hardcover.
 * @param key - The Hardcover API key.
 * @param now - When it is, in milliseconds.
 * @returns The books.
 */
const readHardcoverTrending = async (
  fetcher: typeof fetch,
  key: string,
  now: number,
): Promise<{ title: string; author: string | null }[]> => {
  const ask = async (query: string, variables: Readonly<Record<string, string | number[]>>) => {
    const answer = await fetcher(HARDCOVER, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: key.startsWith('Bearer ') ? key : `Bearer ${key}`,
      },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(10_000),
    }).catch(() => null);

    return answer?.ok === true
      ? JsonValueSchema.catch(null).parse(await answer.json().catch(() => null))
      : null;
  };
  const trending = TrendingSchema.safeParse(
    await ask(
      `query Trending($from: date!, $to: date!) { books_trending(from: $from, to: $to, limit: ${TRENDING.toString()}, offset: 0) { ids } }`,
      {
        from: new Date(now - WINDOW_DAYS * DAY_MS).toISOString().slice(0, 10),
        to: new Date(now).toISOString().slice(0, 10),
      },
    ),
  );

  if (!trending.success || trending.data.data.books_trending.ids.length === 0) {
    return [];
  }

  const ids = trending.data.data.books_trending.ids;
  const books = BooksSchema.safeParse(
    await ask(
      'query Books($ids: [Int!]) { books(where: {id: {_in: $ids}}) { id title contributions { author { name } } } }',
      { ids },
    ),
  );

  if (!books.success) {
    return [];
  }

  const byId = new Map(books.data.data.books.map((book) => [book.id, book]));

  return ids.flatMap((id) => {
    const book = byId.get(id);

    return book === undefined
      ? []
      : [{ title: book.title, author: book.contributions[0]?.author?.name ?? null }];
  });
};

export { readHardcoverTrending };
