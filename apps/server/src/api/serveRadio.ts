import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { readStationPlaylist } from '@ValenceServer/radio/readStationPlaylist';
import {
  addRadioRoute,
  browseRadioRoute,
  dropRadioRoute,
  favouriteRadioRoute,
  importRadioRoute,
  myRadioRoute,
  playedRadioRoute,
  radioNowRoute,
  searchRadioRoute,
} from '@ValenceServer/routes/RadioRoute';
import { refuse } from '@ValenceI18n/refuse';
import type { OpenAPIHono } from '@hono/zod-openapi';
import type { RadioStation } from '@ValenceContracts/schemas/RadioStation';
import type { AppContext } from '@ValenceServer/api/AppContext';

const RECENT = 20;

const ON_A_PAGE = 40;

const MOST_IMPORTED = 200;

const StreamQuerySchema = z.object({ url: z.string().url().max(2000) });

/**
 * Serves internet radio: the stations each profile keeps — favourites, those played lately and its
 * own — the open directory to search and browse, adding stations by address or from an M3U or PLS
 * file, and playing a station through the server with what it says is on.
 *
 * @param app - The app to add the routes to.
 * @param context - What the routes need.
 */
const serveRadio = (
  app: OpenAPIHono,
  context: Pick<AppContext, 'radio' | 'readProfileId'>,
): void => {
  const { radio, readProfileId } = context;

  if (radio === undefined) {
    return;
  }

  const nobody = refuse('error.common.nobodyIsSignedIn');

  app.openapi(myRadioRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    const kept = await radio.store.list(profileId);

    return context.json(
      {
        favourites: kept
          .filter((station) => station.isFavourite)
          .toSorted((one, other) => one.name.localeCompare(other.name)),
        recent: kept
          .filter((station) => station.playedAt !== null)
          .toSorted((one, other) => (other.playedAt ?? '').localeCompare(one.playedAt ?? ''))
          .slice(0, RECENT),
        own: kept.filter((station) => station.isOwn),
      },
      200,
    );
  });

  app.openapi(searchRadioRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    const { query, country, tag, order, page } = context.req.valid('query');
    const [found, kept] = await Promise.all([
      radio.search({
        order,
        limit: ON_A_PAGE,
        offset: (page - 1) * ON_A_PAGE,
        ...(query === undefined ? {} : { name: query }),
        ...(country === undefined ? {} : { countryCode: country }),
        ...(tag === undefined ? {} : { tag }),
      }),
      radio.store.list(profileId),
    ]);
    const favourites = new Set(kept.filter((one) => one.isFavourite).map((one) => one.key));

    return context.json(
      {
        stations: found.map((station) => ({
          ...station,
          isFavourite: favourites.has(station.key),
        })),
      },
      200,
    );
  });

  app.openapi(browseRadioRoute, async (context) => {
    if ((await readProfileId(context.req.raw.headers)) === null) {
      return context.json(nobody, 401);
    }

    return context.json(await radio.browse(), 200);
  });

  app.openapi(favouriteRadioRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    const { station, isFavourite } = context.req.valid('json');

    await radio.store.keep(profileId, station, { isFavourite });

    return context.body(null, 204);
  });

  app.openapi(playedRadioRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    await radio.store.keep(profileId, context.req.valid('json'), { isPlayed: true });

    return context.body(null, 204);
  });

  /**
   * A station of a profile's own, as kept: favourited, since adding it says as much.
   *
   * @param given - What it was given as.
   * @returns The station.
   */
  const ownStation = (given: {
    name: string;
    streamUrl: string;
    logoUrl?: string | null | undefined;
    tags?: string[] | undefined;
  }): RadioStation => ({
    key: `own:${randomUUID()}`,
    name: given.name,
    streamUrl: given.streamUrl,
    logoUrl: given.logoUrl ?? null,
    country: null,
    tags: given.tags ?? [],
    codec: null,
    bitrate: null,
    isFavourite: true,
    isOwn: true,
    playedAt: null,
  });

  app.openapi(addRadioRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    const station = ownStation(context.req.valid('json'));

    await radio.store.keep(profileId, station, { isFavourite: true, isOwn: true });

    return context.json(station, 201);
  });

  app.openapi(importRadioRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    const stations = readStationPlaylist(context.req.valid('json').text)
      .slice(0, MOST_IMPORTED)
      .map(ownStation);

    for (const station of stations) {
      await radio.store.keep(profileId, station, { isFavourite: true, isOwn: true });
    }

    return context.json({ stations }, 200);
  });

  app.openapi(dropRadioRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    await radio.store.forget(profileId, context.req.valid('param').key);

    return context.body(null, 204);
  });

  app.openapi(radioNowRoute, async (context) => {
    if ((await readProfileId(context.req.raw.headers)) === null) {
      return context.json(nobody, 401);
    }

    return context.json({ title: radio.relay.nowPlaying(context.req.valid('query').url) }, 200);
  });

  app.get('/api/radio/stream', async (context) => {
    if ((await readProfileId(context.req.raw.headers)) === null) {
      return context.json(nobody, 401);
    }

    const asked = StreamQuerySchema.safeParse({ url: context.req.query('url') });

    if (!asked.success) {
      return context.json(refuse('error.radio.thatStationCannotBePlayed'), 400);
    }

    const sound = await radio.relay.open(asked.data.url, context.req.raw.signal);

    return sound ?? context.json(refuse('error.radio.thatStationCannotBePlayed'), 502);
  });
};

export { serveRadio };
