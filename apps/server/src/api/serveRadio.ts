import { createHash, randomUUID } from 'node:crypto';
import { bodyOf } from '@ValenceI18n/bodyOf';
import { CROPS } from '@ValenceServer/pictures/CROPS';
import { forgetPicture } from '@ValenceServer/pictures/forgetPicture';
import { frameFromQuery } from '@ValenceServer/pictures/frameFromQuery';
import { keepPicture } from '@ValenceServer/pictures/keepPicture';
import { readPicture } from '@ValenceServer/pictures/readPicture';
import { ARTWORK_LIMITS } from '@ValenceServer/playlists/ARTWORK_LIMITS';
import { describePictureFault } from '@ValenceServer/profiles/describePictureFault';
import {
  extensionFor,
  whatIsWrongWithThePicture,
} from '@ValenceServer/profiles/whatIsWrongWithThePicture';
import { tooBigToRead } from '@ValenceServer/api/tooBigToRead';
import { withIcons } from '@ValenceServer/radio/withIcons';
import { RadioIconScopeSchema } from '@ValenceContracts/schemas/RadioStation';
import type { Permission } from '@ValenceContracts/schemas/Permission';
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
  radioIconAddressRoute,
  radioNowRoute,
  searchRadioRoute,
} from '@ValenceServer/routes/RadioRoute';
import { refuse } from '@ValenceI18n/refuse';
import { screenTimeRefusalFor } from '@ValenceServer/screenTime/screenTimeRefusalFor';
import type { ScreenTimeClock } from '@ValenceServer/screenTime/createScreenTimeClock';
import type { OpenAPIHono } from '@hono/zod-openapi';
import type { RadioStation } from '@ValenceContracts/schemas/RadioStation';
import type { AppContext } from '@ValenceServer/api/AppContext';

const RECENT = 20;

const ON_A_PAGE = 40;

const MOST_IMPORTED = 200;

const StreamQuerySchema = z.object({ url: z.string().url().max(2000) });

const ICON_NAME = /^[a-f0-9]{16}-\d+\.[a-z]+$/u;

/**
 * Serves internet radio: the stations each profile keeps — favourites, those played lately and its
 * own — the open directory to search and browse, adding stations by address or from an M3U or PLS
 * file, and playing a station through the server with what it says is on. A child's profile is
 * turned away from all of it, since nothing says what is said on a station, and a profile whose
 * screen time is up, or whose bedtime it is, starts no station.
 *
 * @param app - The app to add the routes to.
 * @param context - What the routes need.
 */
const serveRadio = (
  app: OpenAPIHono,
  context: Pick<AppContext, 'radio' | 'readProfileId'> & {
    requires?: ((headers: Headers, permission: Permission) => Promise<boolean>) | undefined;
    isAChildsProfile?: ((profileId: string | null) => Promise<boolean>) | undefined;
    screenTimeClock?: Pick<ScreenTimeClock, 'mayStart'> | undefined;
  },
): void => {
  const { radio, readProfileId, requires, isAChildsProfile, screenTimeClock } = context;

  if (radio === undefined) {
    return;
  }

  const nobody = refuse('error.common.nobodyIsSignedIn');

  app.use('/api/radio/*', async (context, next) => {
    if ((await isAChildsProfile?.(await readProfileId(context.req.raw.headers))) === true) {
      return context.json(refuse('error.radio.aChildsProfileHasNoRadio'), 403);
    }

    await next();

    return undefined;
  });

  /**
   * The stations given, with the icons chosen for them in place of their logos.
   *
   * @param profileId - Whose personal icons count.
   * @param stations - The stations.
   * @returns The stations, iconed.
   */
  const iconed = async (profileId: string, stations: readonly RadioStation[]) =>
    withIcons(
      stations,
      await radio.store.iconsFor(
        profileId,
        stations.map((station) => station.key),
      ),
    );

  /**
   * A station as kept, with the logo it came with rather than an icon chosen for it.
   *
   * @param station - The station, as a client sent it back.
   * @returns The station.
   */
  const asItCame = (station: RadioStation): RadioStation => ({
    ...station,
    logoUrl: station.defaultLogoUrl,
  });

  /**
   * Who an icon is given for, where whoever asks may give it: themselves, or everyone where they
   * may change the server's settings.
   *
   * @param headers - The request's headers.
   * @param profileId - Who is asking.
   * @param asked - Who it was asked to be for.
   * @returns The owner to keep it under (nothing for everyone), or false where they may not.
   */
  const ownerFor = async (
    headers: Headers,
    profileId: string,
    asked: string | undefined,
  ): Promise<string | null | false> => {
    const scope = RadioIconScopeSchema.catch('mine').parse(asked);

    if (scope === 'mine') {
      return profileId;
    }

    return requires !== undefined && (await requires(headers, 'library.edit')) ? null : false;
  };

  app.openapi(myRadioRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    const kept = await iconed(profileId, await radio.store.list(profileId));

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
        stations: (await iconed(profileId, found)).map((station) => ({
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

    await radio.store.keep(profileId, asItCame(station), { isFavourite });

    return context.body(null, 204);
  });

  app.openapi(playedRadioRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    await radio.store.keep(profileId, asItCame(context.req.valid('json')), { isPlayed: true });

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
    defaultLogoUrl: null,
    iconScope: null,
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

  app.openapi(radioIconAddressRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    const { url, scope } = context.req.valid('json');
    const owner = await ownerFor(context.req.raw.headers, profileId, scope);

    if (owner === false) {
      return context.json(refuse('error.radio.onlyAnAdministratorChangesAStation'), 403);
    }

    const was = await radio.store.setIcon(owner, context.req.valid('param').key, { url });

    if (was !== null) {
      await forgetPicture(radio.iconDirectory, was);
    }

    return context.body(null, 204);
  });

  app.put('/api/radio/stations/:key/icon', tooBigToRead(ARTWORK_LIMITS), async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    const key = context.req.param('key');
    const owner = await ownerFor(context.req.raw.headers, profileId, context.req.query('scope'));

    if (owner === false) {
      return context.json(refuse('error.radio.onlyAnAdministratorChangesAStation'), 403);
    }

    const picture = {
      body: new Uint8Array(await context.req.arrayBuffer()),
      contentType: context.req.header('content-type') ?? '',
    };
    const wrong =
      (await whatIsWrongWithThePicture(picture, ARTWORK_LIMITS)) ??
      (await (async () => {
        const name = `${createHash('sha256')
          .update(`${owner ?? '*'}\n${key}`)
          .digest('hex')
          .slice(0, 16)}-${Date.now().toString()}${extensionFor(picture.contentType) ?? '.png'}`;
        const unkept = await keepPicture(radio.iconDirectory, name, picture.body, {
          crop: CROPS.cover,
          frame: frameFromQuery(context.req.query()),
        });

        if (unkept !== null) {
          return unkept;
        }

        const was = await radio.store.setIcon(owner, key, { pictureName: name });

        if (was !== null) {
          await forgetPicture(radio.iconDirectory, was);
        }

        return null;
      })());

    if (wrong !== null) {
      const said = describePictureFault(wrong, ARTWORK_LIMITS);

      return context.json(bodyOf(said), said.status);
    }

    return context.body(null, 204);
  });

  app.delete('/api/radio/stations/:key/icon', async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    const owner = await ownerFor(context.req.raw.headers, profileId, context.req.query('scope'));

    if (owner === false) {
      return context.json(refuse('error.radio.onlyAnAdministratorChangesAStation'), 403);
    }

    const was = await radio.store.dropIcon(owner, context.req.param('key'));

    if (was !== null) {
      await forgetPicture(radio.iconDirectory, was);
    }

    return context.body(null, 204);
  });

  app.get('/api/radio/icons/:name', async (context) => {
    if ((await readProfileId(context.req.raw.headers)) === null) {
      return context.json(nobody, 401);
    }

    const name = context.req.param('name');
    const picture = ICON_NAME.test(name) ? await readPicture(radio.iconDirectory, name) : null;

    return picture === null
      ? context.json(refuse('error.radio.thatIconIsNotThere'), 404)
      : context.body(picture.body.slice().buffer, 200, {
          'content-type': picture.contentType,
          'cache-control': 'private, max-age=31536000, immutable',
        });
  });

  app.openapi(radioNowRoute, async (context) => {
    if ((await readProfileId(context.req.raw.headers)) === null) {
      return context.json(nobody, 401);
    }

    return context.json({ title: radio.relay.nowPlaying(context.req.valid('query').url) }, 200);
  });

  app.get('/api/radio/stream', async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    const asked = StreamQuerySchema.safeParse({ url: context.req.query('url') });

    if (!asked.success) {
      return context.json(refuse('error.radio.thatStationCannotBePlayed'), 400);
    }

    const overScreenTime = await screenTimeRefusalFor(
      screenTimeClock,
      profileId,
      null,
      'music',
      asked.data.url,
    );

    if (overScreenTime !== null) {
      return context.json(overScreenTime, 403);
    }

    const sound = await radio.relay.open(asked.data.url, context.req.raw.signal);

    return sound ?? context.json(refuse('error.radio.thatStationCannotBePlayed'), 502);
  });
};

export { serveRadio };
