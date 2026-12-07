import { describe, expect, it, vi } from 'vitest';
import { readHardcoverMatches } from './readHardcoverMatches';

const BOOK = {
  id: 7,
  title: 'The Long Way Home',
  subtitle: null,
  description: 'A long way.',
  release_year: 2019,
  image: { url: 'https://hc.example/book.jpg' },
  cached_tags: { Genre: [{ tag: 'Fiction' }] },
  contributions: [{ contribution: null, author: { name: 'Ada Writer' } }],
  featured_book_series: { position: 2, series: { name: 'Roads' } },
};

const EDITION = {
  id: 70,
  title: null,
  subtitle: null,
  asin: 'B000000001',
  audio_seconds: 36_000,
  release_year: 2020,
  publisher: { name: 'Big House' },
  language: { language: 'English' },
  image: null,
  contributions: [
    { contribution: 'Narrator', author: { name: 'Sam Reader' } },
    { contribution: null, author: { name: 'Ada Writer' } },
  ],
};

/**
 * A fetch that answers Hardcover's questions in turn with what it is given.
 *
 * @param answers - The answers, in order.
 * @returns The fetch, and what it was asked.
 */
const answering = (...answers: object[]) => {
  const fetcher = vi.fn((_url: string | URL | Request, _init?: RequestInit) =>
    Promise.resolve(Response.json(answers.shift() ?? {})),
  );

  return { fetcher, asked: fetcher.mock.calls };
};

describe('readHardcoverMatches', () => {
  it('reads each audio edition of the books a search finds, with its narrators', async () => {
    const { fetcher } = answering(
      { data: { search: { ids: ['7'] } } },
      { data: { books: [{ ...BOOK, editions: [EDITION] }] } },
    );

    expect(await readHardcoverMatches(fetcher, 'key', { query: 'long way home' })).toEqual([
      {
        source: 'hardcover',
        id: '70',
        asin: 'B000000001',
        title: 'The Long Way Home',
        subtitle: null,
        authors: ['Ada Writer'],
        narrators: ['Sam Reader'],
        series: { name: 'Roads', position: 2 },
        year: 2020,
        runtimeSeconds: 36_000,
        language: 'English',
        publisher: 'Big House',
        coverUrl: 'https://hc.example/book.jpg',
        isAbridged: false,
        overview: 'A long way.',
        genres: ['Fiction'],
      },
    ]);
  });

  it('asks with the key as a bearer token', async () => {
    const { fetcher, asked } = answering({ data: { search: { ids: [] } } });

    await readHardcoverMatches(fetcher, 'abc', { query: 'x' });

    expect(new Headers(asked[0]?.[1]?.headers).get('authorization')).toBe('Bearer abc');
  });

  it('reads one edition by its id', async () => {
    const { fetcher } = answering({ data: { editions: [{ ...EDITION, book: BOOK }] } });

    expect(await readHardcoverMatches(fetcher, 'key', { id: '70' })).toMatchObject([
      { id: '70', narrators: ['Sam Reader'] },
    ]);
  });

  it('finds nothing where Hardcover refuses', async () => {
    const fetcher = vi.fn(() => Promise.resolve(new Response('no', { status: 401 })));

    expect(await readHardcoverMatches(fetcher, 'key', { query: 'x' })).toEqual([]);
  });
});
