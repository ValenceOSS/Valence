import { describe, expect, it } from 'vitest';
import { MUSIC_SOURCES_DEFAULTS } from '@ValenceContracts/schemas/MusicSources';
import type { MusicSources } from '@ValenceContracts/schemas/MusicSources';
import { createMusicSourceRoutes } from './createMusicSourceRoutes';

/**
 * A store kept in memory.
 *
 * @returns The store.
 */
const aStore = () => {
  let kept: MusicSources = MUSIC_SOURCES_DEFAULTS;

  return {
    read: () => Promise.resolve(kept),
    write: (sources: MusicSources) => {
      kept = sources;

      return Promise.resolve(sources);
    },
  };
};

describe('createMusicSourceRoutes', () => {
  it('reads the orders', async () => {
    const routes = createMusicSourceRoutes(aStore());
    const response = await routes.request('/music-sources');

    expect(await response.json()).toEqual(MUSIC_SOURCES_DEFAULTS);
  });

  it('changes them', async () => {
    const routes = createMusicSourceRoutes(aStore());
    const next = { songs: ['torrent', 'usenet', 'soulseek'], albums: null };
    const response = await routes.request('/music-sources', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(next),
    });

    expect(response.status).toBe(200);
    expect(await (await routes.request('/music-sources')).json()).toEqual(next);
  });

  it('refuses an order that leaves a kind out', async () => {
    const routes = createMusicSourceRoutes(aStore());
    const response = await routes.request('/music-sources', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ songs: ['torrent'], albums: null }),
    });

    expect(response.status).toBe(400);
  });
});
