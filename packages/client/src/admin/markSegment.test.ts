import { afterEach, describe, expect, it, vi } from 'vitest';
import { markSegment } from './markSegment';

afterEach(() => {
  vi.unstubAllGlobals();
});

const ANSWER = {
  markers: [
    {
      kind: 'intro',
      detected: null,
      manual: { startSeconds: 10, endSeconds: 70 },
      isTurnedOff: false,
    },
  ],
  files: 8,
};

describe('markSegment', () => {
  it('sets a stretch on a whole season, and reads back what the file has now', async () => {
    const fetching = vi.fn((_url: string, _init?: RequestInit) =>
      Promise.resolve(Response.json(ANSWER)),
    );

    vi.stubGlobal('fetch', fetching);

    await expect(
      markSegment('file', 'intro', { startSeconds: 10, endSeconds: 70 }, true),
    ).resolves.toEqual(ANSWER);
    expect(fetching.mock.calls[0]?.[0]).toBe('/api/media/file/segments/markers/intro');
    expect(fetching.mock.calls[0]?.[1]).toMatchObject({
      method: 'PUT',
      body: JSON.stringify({ span: { startSeconds: 10, endSeconds: 70 }, isWholeSeason: true }),
    });
  });

  it('turns a stretch off', async () => {
    const fetching = vi.fn((_url: string, _init?: RequestInit) =>
      Promise.resolve(Response.json(ANSWER)),
    );

    vi.stubGlobal('fetch', fetching);

    await markSegment('file', 'credits', null, false);

    expect(fetching.mock.calls[0]?.[1]).toMatchObject({
      body: JSON.stringify({ span: null, isWholeSeason: false }),
    });
  });

  it('passes on why it was refused', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json({ error: 'Too long.' }, { status: 400 }))),
    );

    await expect(
      markSegment('file', 'intro', { startSeconds: 0, endSeconds: 9999 }, false),
    ).rejects.toThrow('Too long.');
  });
});
