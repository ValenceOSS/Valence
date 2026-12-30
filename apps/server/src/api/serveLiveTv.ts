import { boundedAnswer } from '@ValenceServer/linking/boundedAnswer';
import {
  changeLiveSourceRoute,
  addLiveSourceRoute,
  changeLiveGuideRoute,
  offsetLiveGuideRoute,
  dropLiveChannelRoute,
  iptvOrgCatalogueRoute,
  keepLiveChannelRoute,
  listLiveSourcesRoute,
  liveGuideRoute,
  liveRecordingsRoute,
  liveSourceCategoriesRoute,
  refreshLiveSourceRoute,
  removeLiveSourceRoute,
  watchLiveChannelRoute,
  watchLiveRecordingRoute,
  xtreamAccountRoute,
  xtreamCategoriesRoute,
} from '@ValenceServer/routes/LiveTvRoute';
import { checkEmbed } from '@ValenceServer/live/checkEmbed';
import { isKeptFromAdultChannels } from '@ValenceServer/live/isKeptFromAdultChannels';
import { LiveWatchAskSchema } from '@ValenceContracts/schemas/LiveTv';
import { toMessage } from '@ValenceI18n/toMessage';
import { createPublicOnlyFetch } from '@ValenceServer/live/createPublicOnlyFetch';
import { probeStream } from '@ValenceServer/live/probeStream';
import { UPLOADED_LOGO } from '@ValenceServer/live/UPLOADED_LOGO';
import { describePictureFault } from '@ValenceServer/profiles/describePictureFault';
import { bodyOf } from '@ValenceI18n/bodyOf';
import type { AppContext } from '@ValenceServer/api/AppContext';
import type { StoredLiveChannel } from '@ValenceServer/live/LiveTvStore';
import type { LiveLeaving } from '@ValenceContracts/schemas/LiveTv';
import { sniffLogoType } from '@ValenceServer/live/sniffLogoType';
import type { OpenAPIHono } from '@hono/zod-openapi';
import { refuse } from '@ValenceI18n/refuse';
import { refuseWith } from '@ValenceI18n/refuseWith';
import type { RefusalBody } from '@ValenceI18n/RefusalBody';
import { screenTimeRefusalFor } from '@ValenceServer/screenTime/screenTimeRefusalFor';

const GUIDE_SHOWS_BEHIND_MS = 60 * 60 * 1000;

const GUIDE_SHOWS_AHEAD_MS = 12 * 60 * 60 * 1000;

const MOST_GUIDE_MS = 8 * 24 * 60 * 60 * 1000;

const MOST_LOGO_BYTES = 4 * 1024 * 1024;

type Started = { manifestUrl: string } | RefusalBody;

const PROVIDER_CATCHES_UP_MS = 1500;

/**
 * Registers the live TV endpoints: the sources, which only an admin who may change the server's
 * settings adds, reads again or removes; and the guide, favourites and watching, which anybody
 * signed in may use. A channel is always played through this server, never from its provider,
 * except an embedded page, which the browser frames itself once the server has seen it allows that.
 * A single stream or embedded page can be given a picture an admin uploads, to show as its logo.
 * A profile whose screen time is up, or whose bedtime it is, starts no channel or recording.
 *
 * @param app - The application to register them on.
 * @param context - What they are answered with.
 */
const serveLiveTv = (app: OpenAPIHono, context: AppContext): void => {
  const {
    liveTv,
    library,
    profileLimits,
    requires,
    readProfileId,
    readAccount,
    screenTimeClock,
    forwardedFileHeaders,
    neverKeep,
    tooBigToRead,
  } = context;

  /**
   * Whether whoever is asking is kept from channels for adults, by an age limit on their account or
   * their profile.
   *
   * @param headers - The request's headers.
   * @returns Whether they are kept from them.
   */
  const isKeptFromAdult = async (headers: Headers): Promise<boolean> => {
    const [account, profileId] = await Promise.all([readAccount(headers), readProfileId(headers)]);
    const [ofAccount, ofProfile] = await Promise.all([
      account === null ? Promise.resolve([]) : library.ceilingsFor(account.id),
      profileId === null ? Promise.resolve([]) : profileLimits.ceilingsFor(profileId),
    ]);

    return isKeptFromAdultChannels([...ofAccount, ...ofProfile]);
  };

  /**
   * Joins a channel the media service is already making, first making room for it where its
   * provider allows only so many streams; a media service that cannot be asked answers nothing.
   *
   * @param channel - The channel, or a recording of it.
   * @param roomFor - How many streams its provider allows, where it says.
   * @param leaving - The address of what the viewer is leaving, where they said.
   * @param viewer - Who is asking, so what they leave is not stopped under somebody else.
   * @returns The channel's playlist if it was joined, and how many others from its provider run.
   */
  const joinedOf = (
    channel: StoredLiveChannel,
    roomFor: number | null,
    leaving: string | null,
    viewer: string | null,
  ) =>
    Promise.resolve()
      .then(async () => (await liveTv?.joinTranscoded?.(channel, roomFor, leaving, viewer)) ?? null)
      .catch(() => null);

  /**
   * Who is watching, told apart by their account and profile, so the channel one of them leaves
   * is never stopped while another is still watching it.
   *
   * @param headers - The request's headers.
   * @returns Who they are, or nothing where nobody is signed in.
   */
  const viewerOf = async (headers: Headers): Promise<string | null> => {
    const [account, profileId] = await Promise.all([readAccount(headers), readProfileId(headers)]);

    return account === null ? null : `${account.id}:${profileId ?? ''}`;
  };

  /**
   * Where the channel or recording a viewer is leaving streams from, where they said, so its stream
   * can be given to what they are starting.
   *
   * @param leaving - What they are leaving, or nothing.
   * @returns Its stream's address, or nothing where it cannot be told.
   */
  const leavingAddressOf = async (leaving: LiveLeaving | null): Promise<string | null> => {
    const left =
      leaving === null ? null : ((await liveTv?.service.channel(leaving.channelId)) ?? null);

    if (leaving === null || left === null) {
      return null;
    }

    if (leaving.startsAt === undefined || leaving.endsAt === undefined) {
      return left.streamUrl;
    }

    const address = await liveTv?.service.recordingAddressOf(
      leaving.channelId,
      new Date(leaving.startsAt),
      new Date(leaving.endsAt),
    );

    return typeof address === 'string' ? address : null;
  };

  const starting = new Map<string, Promise<Started>>();

  /**
   * Starts a stream once however many ask for it at the same moment: a second viewer, or a page
   * that asks twice, waits for the start already under way and is given what it gave, rather than
   * asking the provider again for a stream an account may have only one of.
   *
   * @param key - The stream's address.
   * @param start - How to start it.
   * @returns What starting it gave.
   */
  const once = (key: string, start: () => Promise<Started>): Promise<Started> => {
    const held = starting.get(key);

    if (held !== undefined) {
      return held;
    }

    const started = start().finally(() => {
      starting.delete(key);
    });

    starting.set(key, started);

    return started;
  };

  /**
   * Plays a channel live through this server: joined where it is already playing, after making room
   * where its provider allows only so many streams; and otherwise checked, directly or through the
   * proxy, then relayed as it is or made into HLS by the media service. An Xtream provider's channel
   * always goes through the media service, even sent as HLS, so one stream from it is shared, kept
   * to what the account allows and handed on when its viewer moves on.
   *
   * A provider can take a moment to see a stream Valence has just let go of as closed, so where one
   * that limits its streams refuses, it is asked once more after a short wait.
   *
   * @param channel - The channel.
   * @param roomFor - How many streams its provider allows, where it says.
   * @param leaving - The address of what the viewer is leaving, where they said.
   * @param viewer - Who is asking.
   * @returns Where to play it from, or why it cannot be played.
   */
  const startLive = async (
    channel: StoredLiveChannel,
    roomFor: number | null,
    leaving: string | null,
    viewer: string | null,
  ): Promise<Started> => {
    if (liveTv === undefined) {
      return refuse('error.live.noSuchChannel');
    }

    const joined = await joinedOf(channel, roomFor, leaving, viewer);

    if (joined !== null && joined.manifestUrl !== null) {
      return { manifestUrl: joined.manifestUrl };
    }

    if (roomFor !== null && joined !== null && joined.others >= roomFor) {
      return refuseWith(toMessage('error.live.count.allStreamsAreInUse', { count: roomFor }));
    }

    const { routes } = liveTv;
    const firstLook = await probeStream(channel.streamUrl, channel, routes.fetcherOf('direct'));
    const direct =
      firstLook === 'refused' && roomFor !== null
        ? await new Promise<void>((resolve) => {
            setTimeout(resolve, PROVIDER_CATCHES_UP_MS);
          }).then(() => probeStream(channel.streamUrl, channel, routes.fetcherOf('direct')))
        : firstLook;
    const isFailing = direct === 'refused' || direct === 'unreachable';
    const proxied =
      isFailing && routes.hasProxy
        ? await probeStream(channel.streamUrl, channel, routes.fetcherOf('proxy'))
        : null;
    const usesProxy =
      proxied !== null && proxied !== 'refused' && proxied !== 'unreachable' && proxied !== 'gone';
    const health = usesProxy ? proxied : direct;

    routes.choose(channel.id, usesProxy ? 'proxy' : 'direct');

    if (health === 'refused') {
      return refuse(
        joined !== null && joined.others > 0
          ? 'error.live.everyStreamMayBeInUse'
          : 'error.live.theBroadcasterRefusedIt',
      );
    }

    if (health === 'gone') {
      return refuse('error.live.theStreamIsGone');
    }

    if (health === 'unreachable') {
      return refuse('error.live.theStreamDidNotAnswer');
    }

    if (health === 'notAStream') {
      return refuse('error.live.thatIsNotAStream');
    }

    const isRelayed =
      (health === 'hls' || health === 'dash') && !(await liveTv.service.isXtream(channel));
    const manifestUrl = isRelayed
      ? liveTv.relay.linkFor(channel.id, channel.streamUrl)
      : ((await liveTv.startTranscoded?.(channel, usesProxy ? routes.proxy : null)) ?? null);

    return manifestUrl === null
      ? refuse('error.live.thatChannelCouldNotBeStarted')
      : { manifestUrl };
  };

  /**
   * Plays a recording of an earlier programme through the media service, which keeps every segment
   * so it plays from its start: joined where somebody is already watching it, after making room
   * where its provider allows only so many streams.
   *
   * @param recording - The channel, with the recording's address in place of its stream's.
   * @param roomFor - How many streams its provider allows, where it says.
   * @param leaving - The address of what the viewer is leaving, where they said.
   * @param viewer - Who is asking.
   * @returns Where to play it from, or why it cannot be played.
   */
  const startRecording = async (
    recording: StoredLiveChannel,
    roomFor: number | null,
    leaving: string | null,
    viewer: string | null,
  ): Promise<Started> => {
    const joined = await joinedOf(recording, roomFor, leaving, viewer);

    if (joined !== null && joined.manifestUrl !== null) {
      return { manifestUrl: joined.manifestUrl };
    }

    if (roomFor !== null && joined !== null && joined.others >= roomFor) {
      return refuseWith(toMessage('error.live.count.allStreamsAreInUse', { count: roomFor }));
    }

    const manifestUrl = (await liveTv?.startTranscoded?.(recording, null, true)) ?? null;

    return manifestUrl === null
      ? refuse('error.live.thatChannelCouldNotBeStarted')
      : { manifestUrl };
  };

  /**
   * How to fetch for a channel: held to the public internet where its playlist came from there,
   * so a playlist cannot point this server at its own network, and as given otherwise.
   *
   * @param channel - The channel being fetched for.
   * @param inner - How the channel's addresses are reached.
   * @returns The fetch to use.
   */
  const fetcherFor = async (channel: StoredLiveChannel, inner: typeof fetch) =>
    (await liveTv?.service.isFromThePublicInternet(channel)) === true
      ? createPublicOnlyFetch(inner)
      : inner;

  const isAdmin = (headers: Headers) => requires(headers, 'server.settings');

  app.openapi(listLiveSourcesRoute, async (context) => {
    if (!(await isAdmin(context.req.raw.headers))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    return context.json({ sources: (await liveTv?.service.sources()) ?? [] }, 200);
  });

  app.openapi(addLiveSourceRoute, async (context) => {
    if (!(await isAdmin(context.req.raw.headers)) || liveTv === undefined) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    return context.json(await liveTv.service.add(context.req.valid('json')), 201);
  });

  app.openapi(removeLiveSourceRoute, async (context) => {
    if (!(await isAdmin(context.req.raw.headers))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    return (await liveTv?.service.remove(context.req.valid('param').id)) === true
      ? context.body(null, 204)
      : context.json(refuse('error.live.noSuchSource'), 404);
  });

  app.openapi(refreshLiveSourceRoute, async (context) => {
    if (!(await isAdmin(context.req.raw.headers))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const source = (await liveTv?.service.refresh(context.req.valid('param').id)) ?? null;

    return source === null
      ? context.json(refuse('error.live.noSuchSource'), 404)
      : context.json(source, 200);
  });

  app.openapi(xtreamCategoriesRoute, async (context) => {
    if (!(await isAdmin(context.req.raw.headers)) || liveTv === undefined) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const read = await liveTv.service.xtreamCategories(context.req.valid('json'));

    return 'code' in read ? context.json(refuseWith(read), 502) : context.json(read, 200);
  });

  app.openapi(liveSourceCategoriesRoute, async (context) => {
    if (!(await isAdmin(context.req.raw.headers)) || liveTv === undefined) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const read = await liveTv.service.xtreamCategoriesOf(context.req.valid('param').id);

    if (read === null) {
      return context.json(refuse('error.live.noSuchSource'), 404);
    }

    return 'code' in read ? context.json(refuseWith(read), 502) : context.json(read, 200);
  });

  app.openapi(xtreamAccountRoute, async (context) => {
    if (!(await isAdmin(context.req.raw.headers)) || liveTv === undefined) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const read = await liveTv.service.accountOf(context.req.valid('param').id);

    if (read === null) {
      return context.json(refuse('error.live.noSuchSource'), 404);
    }

    return 'code' in read ? context.json(refuseWith(read), 502) : context.json(read, 200);
  });

  app.openapi(liveRecordingsRoute, async (context) => {
    if ((await readAccount(context.req.raw.headers)) === null) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    const { id } = context.req.valid('param');
    const channel = (await liveTv?.service.channel(id)) ?? null;

    if (channel === null || liveTv === undefined) {
      return context.json(refuse('error.live.noSuchChannel'), 404);
    }

    if (channel.isAdult === true && (await isKeptFromAdult(context.req.raw.headers))) {
      return context.json(refuse('error.live.thatChannelIsForAdults'), 403);
    }

    const read = await liveTv.service.recordingsOf(id);

    if (read === null) {
      return context.json(refuse('error.live.thatChannelHasNothingToCatchUpOn'), 404);
    }

    return 'code' in read
      ? context.json(refuseWith(read), 502)
      : context.json({ recordings: read }, 200);
  });

  app.openapi(watchLiveRecordingRoute, async (context) => {
    if ((await readAccount(context.req.raw.headers)) === null) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    const { id } = context.req.valid('param');
    const { startsAt, endsAt, leaving } = context.req.valid('json');
    const channel = (await liveTv?.service.channel(id)) ?? null;

    if (channel === null || liveTv === undefined) {
      return context.json(refuse('error.live.noSuchChannel'), 404);
    }

    if (channel.isAdult === true && (await isKeptFromAdult(context.req.raw.headers))) {
      return context.json(refuse('error.live.thatChannelIsForAdults'), 403);
    }

    const overScreenTime = await screenTimeRefusalFor(
      screenTimeClock,
      await readProfileId(context.req.raw.headers),
      null,
      'video',
      channel.id,
    );

    if (overScreenTime !== null) {
      return context.json(overScreenTime, 403);
    }

    const address = await liveTv.service.recordingAddressOf(
      id,
      new Date(startsAt),
      new Date(endsAt),
    );

    if (address === null) {
      return context.json(refuse('error.live.thatChannelHasNothingToCatchUpOn'), 404);
    }

    if (typeof address !== 'string') {
      return address.code === 'error.live.thatProgrammeCannotBeCaughtUpOn'
        ? context.json(refuseWith(address), 400)
        : context.json(refuseWith(address), 502);
    }

    const recording = { ...channel, streamUrl: address };
    const roomFor = await liveTv.service.roomFor(channel);
    const leavingAddress = roomFor === null ? null : await leavingAddressOf(leaving);
    const viewer = await viewerOf(context.req.raw.headers);
    const started = await once(address, () =>
      startRecording(recording, roomFor, leavingAddress, viewer),
    );

    return 'manifestUrl' in started ? context.json(started, 200) : context.json(started, 502);
  });

  app.openapi(offsetLiveGuideRoute, async (context) => {
    if (!(await isAdmin(context.req.raw.headers))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const { scope, minutes } = context.req.valid('json');
    const moved =
      (await liveTv?.service.offsetGuide(context.req.valid('param').id, scope, minutes)) ?? null;

    return moved === null
      ? context.json(refuse('error.live.noSuchChannelGuide'), 404)
      : context.json({ minutes: moved }, 200);
  });

  app.openapi(changeLiveGuideRoute, async (context) => {
    if (!(await isAdmin(context.req.raw.headers))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const source =
      (await liveTv?.service.changeGuide(
        context.req.valid('param').id,
        context.req.valid('json').guideUrl,
      )) ?? null;

    return source === null
      ? context.json(refuse('error.live.noSuchSource'), 404)
      : context.json(source, 200);
  });

  app.openapi(changeLiveSourceRoute, async (context) => {
    if (!(await isAdmin(context.req.raw.headers))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const changed =
      (await liveTv?.service.change(context.req.valid('param').id, context.req.valid('json'))) ??
      null;

    if (changed === null) {
      return context.json(refuse('error.live.noSuchSource'), 404);
    }

    return 'id' in changed ? context.json(changed, 200) : context.json(refuseWith(changed), 400);
  });

  app.openapi(iptvOrgCatalogueRoute, async (context) => {
    if (!(await isAdmin(context.req.raw.headers))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const catalogue = (await liveTv?.iptvOrg.catalogue()) ?? null;

    return catalogue === null
      ? context.json(refuse('error.live.iptvOrgCouldNotBeReached'), 502)
      : context.json(catalogue, 200);
  });

  app.openapi(liveGuideRoute, async (context) => {
    if ((await readAccount(context.req.raw.headers)) === null) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    const { from, until } = context.req.valid('query');
    const at = Date.now();
    const start = from === undefined ? new Date(at - GUIDE_SHOWS_BEHIND_MS) : new Date(from);
    const asked = until === undefined ? new Date(at + GUIDE_SHOWS_AHEAD_MS) : new Date(until);
    const end = new Date(Math.min(asked.getTime(), start.getTime() + MOST_GUIDE_MS));

    return context.json(
      (await liveTv?.service.guide(
        await readProfileId(context.req.raw.headers),
        start,
        end,
        !(await isKeptFromAdult(context.req.raw.headers)),
      )) ?? {
        channels: [],
        programmes: [],
      },
      200,
    );
  });

  app.openapi(keepLiveChannelRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    return (await liveTv?.service.keep(profileId, context.req.valid('param').id)) === true
      ? context.body(null, 204)
      : context.json(refuse('error.live.noSuchChannel'), 404);
  });

  app.openapi(dropLiveChannelRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    await liveTv?.service.drop(profileId, context.req.valid('param').id);

    return context.body(null, 204);
  });

  app.openapi(watchLiveChannelRoute, async (context) => {
    if ((await readAccount(context.req.raw.headers)) === null) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    const channel = (await liveTv?.service.channel(context.req.valid('param').id)) ?? null;

    if (channel === null || liveTv === undefined) {
      return context.json(refuse('error.live.noSuchChannel'), 404);
    }

    if (channel.isAdult === true && (await isKeptFromAdult(context.req.raw.headers))) {
      return context.json(refuse('error.live.thatChannelIsForAdults'), 403);
    }

    const overScreenTime = await screenTimeRefusalFor(
      screenTimeClock,
      await readProfileId(context.req.raw.headers),
      null,
      'video',
      channel.id,
    );

    if (overScreenTime !== null) {
      return context.json(overScreenTime, 403);
    }

    if (await liveTv.service.isEmbedded(channel)) {
      const page = await checkEmbed(channel.streamUrl, channel, fetch);

      if (!page.isFramable) {
        return context.json(refuse('error.live.thatPageWillNotBeShownHere'), 502);
      }

      return page.health === 'gone'
        ? context.json(refuse('error.live.theStreamIsGone'), 502)
        : context.json({ embedUrl: channel.streamUrl }, 200);
    }

    const roomFor = await liveTv.service.roomFor(channel);
    const asked = LiveWatchAskSchema.safeParse(await context.req.json().catch(() => ({})));
    const leaving =
      roomFor === null ? null : await leavingAddressOf(asked.success ? asked.data.leaving : null);
    const viewer = await viewerOf(context.req.raw.headers);
    const started = await once(channel.streamUrl, () =>
      startLive(channel, roomFor, leaving, viewer),
    );

    return 'manifestUrl' in started ? context.json(started, 200) : context.json(started, 502);
  });

  app.get('/api/live/relay/:channelId', async (context) => {
    const channel = (await liveTv?.service.channel(context.req.param('channelId'))) ?? null;
    const answered =
      channel === null || liveTv === undefined
        ? null
        : await liveTv.relay.answer(
            channel.id,
            { u: context.req.query('u'), e: context.req.query('e'), s: context.req.query('s') },
            channel,
            await fetcherFor(channel, liveTv.routes.fetcherOf(liveTv.routes.routeOf(channel.id))),
          );

    return answered ?? context.json(refuse('error.live.thatLinkHasRunOut'), 403);
  });

  app.get('/api/live/session/:liveId/:name', async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);
    const file =
      viewer === null
        ? null
        : ((await liveTv?.readTranscoded?.(
            context.req.param('liveId'),
            context.req.param('name'),
            viewer,
          )) ?? null);

    if (file === null) {
      return context.json(refuse('error.live.thatChannelCouldNotBeStarted'), 404);
    }

    return context.body(file.body, 200, forwardedFileHeaders(file, neverKeep()));
  });

  app.get('/api/live/relayed/:channelId/:token/*', async (context) => {
    const channel = (await liveTv?.service.channel(context.req.param('channelId'))) ?? null;
    const prefix = `/api/live/relayed/${context.req.param('channelId')}/${context.req.param('token')}/`;
    const url = new URL(context.req.url);
    const answered =
      channel === null || liveTv === undefined || !url.pathname.startsWith(prefix)
        ? null
        : await liveTv.relay.answerInDirectory(
            channel.id,
            context.req.param('token'),
            `${url.pathname.slice(prefix.length)}${url.search}`,
            channel,
            await fetcherFor(channel, liveTv.routes.fetcherOf(liveTv.routes.routeOf(channel.id))),
          );

    return answered ?? context.json(refuse('error.live.thatLinkHasRunOut'), 403);
  });

  app.get('/api/live/channels/:id/logo', async (context) => {
    const channel =
      (await readAccount(context.req.raw.headers)) === null
        ? null
        : ((await liveTv?.service.channel(context.req.param('id'))) ?? null);
    const uploaded =
      channel?.logoUrl?.startsWith(UPLOADED_LOGO) === true
        ? ((await liveTv?.pictures?.read(channel.sourceId)) ?? null)
        : null;

    if (uploaded !== null) {
      return context.body(uploaded.body.slice().buffer, 200, {
        'content-type': uploaded.contentType,
        'cache-control': 'private, max-age=300',
      });
    }

    const logo =
      channel?.logoUrl === null || channel === null || channel.logoUrl.startsWith(UPLOADED_LOGO)
        ? null
        : await (
            await fetcherFor(channel, liveTv?.routes.logos ?? fetch)
          )(channel.logoUrl, {
            signal: AbortSignal.timeout(10_000),
          }).catch(() => null);

    const declared = logo?.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? '';
    const isPicture =
      /^image\/(png|jpe?g|webp|gif|avif|bmp|x-ms-bmp|x-icon|vnd\.microsoft\.icon|svg\+xml)$/u.test(
        declared,
      );

    if (
      logo === null ||
      !logo.ok ||
      logo.body === null ||
      (!isPicture && declared !== 'application/octet-stream')
    ) {
      void logo?.body?.cancel();

      return context.json(refuse('error.live.thatChannelHasNoLogo'), 404);
    }

    const bytes = await boundedAnswer(logo, MOST_LOGO_BYTES)
      .arrayBuffer()
      .then((read) => new Uint8Array(read))
      .catch(() => null);
    const sniffed = bytes === null ? null : sniffLogoType(bytes);
    const declaredType = declared === 'image/jpg' ? 'image/jpeg' : declared;
    const logoType = bytes === null ? null : isPicture ? declaredType : sniffed;

    if (logoType === null || bytes === null) {
      return context.json(refuse('error.live.thatChannelHasNoLogo'), 404);
    }

    return new Response(bytes, {
      status: 200,
      headers: {
        'content-type': logoType,
        'content-security-policy': "default-src 'none'; sandbox",
        'x-content-type-options': 'nosniff',
        'cache-control': 'private, max-age=86400',
      },
    });
  });

  app.put('/api/live/sources/:id/picture', tooBigToRead(), async (context) => {
    if (!(await isAdmin(context.req.raw.headers)) || liveTv === undefined) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const id = context.req.param('id');
    const source = (await liveTv.service.sources()).find((one) => one.id === id) ?? null;

    if (source === null || (source.kind !== 'stream' && source.kind !== 'embed')) {
      return context.json(refuse('error.live.noSuchSource'), 404);
    }

    const wrong =
      liveTv.pictures === undefined
        ? 'unreadable'
        : await liveTv.pictures.save(id, {
            body: new Uint8Array(await context.req.arrayBuffer()),
            contentType: context.req.header('content-type') ?? '',
          });

    if (wrong !== null) {
      const said = describePictureFault(wrong);

      return context.json(bodyOf(said), said.status);
    }

    const changed = await liveTv.service.changeLogo(id, `${UPLOADED_LOGO}${Date.now().toString()}`);

    return changed === null
      ? context.json(refuse('error.live.noSuchSource'), 404)
      : context.json(changed, 200);
  });

  app.delete('/api/live/sources/:id/picture', async (context) => {
    if (!(await isAdmin(context.req.raw.headers)) || liveTv === undefined) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const id = context.req.param('id');

    await liveTv.pictures?.remove(id);

    const changed = await liveTv.service.changeLogo(id, null);

    return changed === null
      ? context.json(refuse('error.live.noSuchSource'), 404)
      : context.json(changed, 200);
  });
};

export { serveLiveTv };
