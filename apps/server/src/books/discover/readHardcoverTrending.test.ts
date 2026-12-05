import { describe, expect, it, vi } from 'vitest';
import { readHardcoverTrending } from './readHardcoverTrending';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';

const NOW = Date.parse('2026-12-04T12:00:00.000Z');

const answering = (...answers: JsonValue[]) => {
  const left = [...answers];

  return vi.fn<typeof fetch>(() =>
    Promise.resolve(
      left.length === 0
        ? new Response(null, { status: 500 })
        : new Response(JSON.stringify(left.shift())),
    ),
  );
};

describe('readHardcoverTrending', () => {
  it('reads what Hardcover’s readers read most this month, in its order, with who wrote each', async () => {
    const fetcher = answering(
      { data: { books_trending: { ids: [2, 1, 3] } } },
      {
        data: {
          books: [
            { id: 1, title: 'One', contributions: [{ author: { name: 'A' } }] },
            { id: 2, title: 'Two', contributions: [] },
          ],
        },
      },
    );

    await expect(readHardcoverTrending(fetcher, 'secret', NOW)).resolves.toEqual([
      { title: 'Two', author: null },
      { title: 'One', author: 'A' },
    ]);

    const [address, sent] = fetcher.mock.calls[0] ?? [];
    const headers = new Headers(sent?.headers);

    expect(address).toBe('https://api.hardcover.app/v1/graphql');
    expect(headers.get('authorization')).toBe('Bearer secret');
    const body = typeof sent?.body === 'string' ? sent.body : '';

    expect(body).toContain('"from":"2026-11-04"');
    expect(body).toContain('"to":"2026-12-04"');
  });

  it('sends a key that already says Bearer as it is', async () => {
    const fetcher = answering({ data: { books_trending: { ids: [] } } });

    await readHardcoverTrending(fetcher, 'Bearer secret', NOW);

    expect(new Headers(fetcher.mock.calls[0]?.[1]?.headers).get('authorization')).toBe(
      'Bearer secret',
    );
  });

  it('reads nothing where nothing is trending, the books cannot be read or Hardcover refuses', async () => {
    await expect(
      readHardcoverTrending(answering({ data: { books_trending: { ids: [] } } }), 'k', NOW),
    ).resolves.toEqual([]);
    await expect(
      readHardcoverTrending(answering({ data: { books_trending: { ids: [1] } } }), 'k', NOW),
    ).resolves.toEqual([]);
    await expect(readHardcoverTrending(answering(), 'k', NOW)).resolves.toEqual([]);
    await expect(
      readHardcoverTrending(
        vi.fn<typeof fetch>(() => Promise.reject(new Error('down'))),
        'k',
        NOW,
      ),
    ).resolves.toEqual([]);
  });
});
