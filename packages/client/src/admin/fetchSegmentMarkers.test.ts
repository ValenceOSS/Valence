import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchSegmentMarkers } from './fetchSegmentMarkers';

afterEach(() => {
  vi.unstubAllGlobals();
});

const INTRO = {
  kind: 'intro',
  detected: { startSeconds: 30, endSeconds: 90, origin: 'chapter' },
  manual: { startSeconds: 28, endSeconds: 88 },
  isTurnedOff: false,
};

describe('fetchSegmentMarkers', () => {
  it('reads what was detected and what was set by hand for each kind of stretch', async () => {
    const fetching = vi.fn((_url: string) =>
      Promise.resolve(Response.json({ markers: [INTRO], files: 1 })),
    );

    vi.stubGlobal('fetch', fetching);

    await expect(fetchSegmentMarkers('file')).resolves.toEqual([INTRO]);
    expect(fetching.mock.calls[0]?.[0]).toBe('/api/media/file/segments/markers');
  });

  it('throws where the server refuses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json({ error: 'No.' }, { status: 404 }))),
    );

    await expect(fetchSegmentMarkers('file')).rejects.toThrow();
  });
});
