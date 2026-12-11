import { afterEach, describe, expect, it, vi } from 'vitest';
import { MUSIC_SOURCES_DEFAULTS } from '@ValenceContracts/schemas/MusicSources';
import { changeMusicSources, fetchMusicSources } from './fetchMusicSources';

/**
 * The server, answering every question with the one body.
 */
const answering = (body: object, status = 200) => {
  const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Response>>(() =>
    Promise.resolve(new Response(JSON.stringify(body), { status })),
  );

  vi.stubGlobal('fetch', fetchMock);

  return fetchMock;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchMusicSources', () => {
  it('reads the orders', async () => {
    answering(MUSIC_SOURCES_DEFAULTS);

    expect(await fetchMusicSources()).toEqual(MUSIC_SOURCES_DEFAULTS);
  });
});

describe('changeMusicSources', () => {
  it('sends the orders whole, and reads them back as kept', async () => {
    const sources = { songs: ['usenet', 'torrent', 'soulseek'] as const, albums: null };
    const fetchMock = answering(sources);

    expect((await changeMusicSources({ ...sources, songs: [...sources.songs] })).value).toEqual(
      sources,
    );
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/admin/requests/music-sources');
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('PUT');
  });

  it('says why they were refused', async () => {
    answering({ error: 'Those aren’t orders for music.' }, 400);

    expect((await changeMusicSources(MUSIC_SOURCES_DEFAULTS)).refusal?.message).toBe(
      'Those aren’t orders for music.',
    );
  });
});
