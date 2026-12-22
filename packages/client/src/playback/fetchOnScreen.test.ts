import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchOnScreen } from './fetchOnScreen';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchOnScreen', () => {
  it('reads who appears and what plays', async () => {
    const body = { people: [], songs: [] };
    const fetching = vi.fn(() => Promise.resolve(Response.json(body)));

    vi.stubGlobal('fetch', fetching);

    await expect(fetchOnScreen('media-1')).resolves.toEqual(body);
    expect(fetching).toHaveBeenCalledWith(
      expect.stringContaining('/api/media/media-1/on-screen'),
      expect.anything(),
    );
  });

  it('says so when the server refuses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(null, { status: 404 }))),
    );

    await expect(fetchOnScreen('media-1')).rejects.toThrow();
  });
});
