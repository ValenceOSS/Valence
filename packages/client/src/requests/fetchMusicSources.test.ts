import { afterEach, describe, expect, it, vi } from 'vitest';
import { MUSIC_SOURCES_DEFAULTS } from '@ValenceContracts/schemas/MusicSources';
import type { MusicSourcesAnswer } from '@ValenceContracts/schemas/MusicSources';
import { changeMusicSources, fetchMusicSources } from './fetchMusicSources';

const ANSWER: MusicSourcesAnswer = { ...MUSIC_SOURCES_DEFAULTS, available: ['torrent', 'usenet'] };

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
  it('reads the orders and the kinds of source there are', async () => {
    answering(ANSWER);

    expect(await fetchMusicSources()).toEqual(ANSWER);
  });
});

describe('changeMusicSources', () => {
  it('sends the orders alone, and reads them back as kept', async () => {
    const changed: MusicSourcesAnswer = { ...ANSWER, songs: ['usenet', 'torrent', 'soulseek'] };
    const fetchMock = answering(changed);

    expect((await changeMusicSources(changed)).value).toEqual(changed);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/admin/requests/music-sources');
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('PUT');
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(
      JSON.stringify({ songs: ['usenet', 'torrent', 'soulseek'], albums: null }),
    );
  });

  it('says why they were refused', async () => {
    answering({ error: 'Those aren’t orders for music.' }, 400);

    expect((await changeMusicSources(ANSWER)).refusal?.message).toBe(
      'Those aren’t orders for music.',
    );
  });
});
