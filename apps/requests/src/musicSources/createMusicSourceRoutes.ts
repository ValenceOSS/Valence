import { Hono } from 'hono';
import { MusicSourcesSchema } from '@ValenceContracts/schemas/MusicSources';
import { readBody } from '@ValenceRequests/readBody';
import type { MusicSourceStore } from '@ValenceRequests/musicSources/createDatabaseMusicSourceStore';
import { refuse } from '@ValenceI18n/refuse';

/**
 * Reads and changes the order the kinds of source are searched in for a song and for an album.
 *
 * @param store - Where the order is kept.
 * @returns The routes.
 */
const createMusicSourceRoutes = (store: MusicSourceStore): Hono => {
  const routes = new Hono();

  routes.get('/music-sources', async (context) => context.json(await store.read()));

  routes.put('/music-sources', async (context) => {
    const next = await readBody(context.req.raw, MusicSourcesSchema);

    return next === null
      ? context.json(refuse('error.requests.thoseAreNotOrdersForMusic'), 400)
      : context.json(await store.write(next));
  });

  return routes;
};

export { createMusicSourceRoutes };
