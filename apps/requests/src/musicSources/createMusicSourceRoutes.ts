import { Hono } from 'hono';
import { MusicSourcesSchema } from '@ValenceContracts/schemas/MusicSources';
import type { MusicSourceKind, MusicSourcesAnswer } from '@ValenceContracts/schemas/MusicSources';
import { readBody } from '@ValenceRequests/readBody';
import type { MusicSourceStore } from '@ValenceRequests/musicSources/createDatabaseMusicSourceStore';
import { refuse } from '@ValenceI18n/refuse';

/**
 * Reads and changes the order the kinds of source are searched in for a song and for an album,
 * each answer saying which kinds of source the service has, so only those are offered to order.
 *
 * @param store - Where the order is kept.
 * @param available - The kinds of source music can come from now.
 * @returns The routes.
 */
const createMusicSourceRoutes = (
  store: MusicSourceStore,
  available: () => Promise<MusicSourceKind[]>,
): Hono => {
  const routes = new Hono();

  routes.get('/music-sources', async (context) =>
    context.json({
      ...(await store.read()),
      available: await available(),
    } satisfies MusicSourcesAnswer),
  );

  routes.put('/music-sources', async (context) => {
    const next = await readBody(context.req.raw, MusicSourcesSchema);

    return next === null
      ? context.json(refuse('error.requests.thoseAreNotOrdersForMusic'), 400)
      : context.json({
          ...(await store.write(next)),
          available: await available(),
        } satisfies MusicSourcesAnswer);
  });

  return routes;
};

export { createMusicSourceRoutes };
