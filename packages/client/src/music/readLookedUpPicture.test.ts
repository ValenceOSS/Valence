import { afterEach, describe, expect, it, vi } from 'vitest';
import { readLookedUpPicture } from './readLookedUpPicture';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('readLookedUpPicture', () => {
  it('asks to be answered at once, and says whether the picture is ready, coming or missing', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 202 })));

    vi.stubGlobal('fetch', fetchMock);

    await expect(readLookedUpPicture('/a')).resolves.toBe('looking');
    expect(fetchMock).toHaveBeenCalledWith(
      '/a',
      expect.objectContaining({ headers: { prefer: 'respond-async' } }),
    );

    fetchMock.mockResolvedValueOnce(new Response(new Uint8Array([1]), { status: 200 }));

    await expect(readLookedUpPicture('/a')).resolves.toBe('ready');

    fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }));

    await expect(readLookedUpPicture('/a')).resolves.toBe('missing');
  });
});
