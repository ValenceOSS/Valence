import { describe, expect, it, vi } from 'vitest';
import { createApp } from '@ValenceServer/App';
import { createMemoryAuth } from '@ValenceServer/auth/createMemoryAuth';
import { createMemoryPermissionService } from '@ValenceServer/auth/createMemoryPermissionService';
import { signedInApp, TEST_ORIGIN } from '@ValenceServer/auth/signUpForTest';
import { createMemoryLibraryService } from '@ValenceServer/library/createMemoryLibraryService';
import { createMemoryPlaybackService } from '@ValenceServer/playback/createMemoryPlaybackService';
import { createMemorySegmentService } from '@ValenceServer/segments/createMemorySegmentService';
import { createMemorySubtitleService } from '@ValenceServer/subtitles/createMemorySubtitleService';
import { createMemoryWatchProgressService } from '@ValenceServer/progress/createMemoryWatchProgressService';
import { createMemoryFavouriteService } from '@ValenceServer/favourites/createMemoryFavouriteService';
import { createMemoryRatingService } from '@ValenceServer/ratings/createMemoryRatingService';
import { createIptvOrgCatalogue } from '@ValenceServer/live/createIptvOrgCatalogue';
import { createLiveRelay } from '@ValenceServer/live/createLiveRelay';
import { createLiveRoutes } from '@ValenceServer/live/createLiveRoutes';
import { createLiveTvService } from '@ValenceServer/live/createLiveTvService';
import { aLiveTvStore } from '@ValenceServer/testing/aLiveTvStore';
import { aStoredLiveSource } from '@ValenceServer/testing/aStoredLiveSource';
import type { LiveTvOptions } from '@ValenceServer/live/LiveTvOptions';
import type { StoredLiveChannel, StoredLiveSource } from '@ValenceServer/live/LiveTvStore';
import { createMemoryProfileService } from '@ValenceServer/profiles/createMemoryProfileService';
import { createMemoryScreenTimeStore } from '@ValenceServer/screenTime/createMemoryScreenTimeStore';
import type { ScreenTimeClock } from '@ValenceServer/screenTime/createScreenTimeClock';

const SOURCE = aStoredLiveSource();

const CHANNEL = {
  number: null,
  name: 'News',
  group: null,
  logoUrl: 'https://logos.example/news',
  guideId: null,
  streamUrl: 'https://streams.example/news.m3u8',
  userAgent: null,
  referrer: null,
  id: 'news',
  sourceId: SOURCE.id,
  position: 0,
  health: null,
  route: null,
  checkedAt: null,
};

type BuildOptions = {
  source?: StoredLiveSource;
  channel?: StoredLiveChannel;
  maximumAge?: number | null;
  mayStart?: ScreenTimeClock['mayStart'];
};

const build = (
  transcoding: Pick<LiveTvOptions, 'joinTranscoded' | 'startTranscoded' | 'readTranscoded'> = {},
  { source = SOURCE, channel = CHANNEL, maximumAge = null, mayStart }: BuildOptions = {},
) => {
  const { auth, settings, store } = createMemoryAuth();
  const permissions = createMemoryPermissionService();
  const held = aLiveTvStore(source);
  const routes = createLiveRoutes('');
  const library = createMemoryLibraryService();

  library.ceilingsFor = () =>
    Promise.resolve(
      maximumAge === null ? [] : [{ libraryId: 'films', maximumAge, allowsUnrated: false }],
    );

  const app = createApp({
    auth,
    settings,
    permissions,
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    library,
    playback: createMemoryPlaybackService(),
    segments: createMemorySegmentService(),
    subtitles: createMemorySubtitleService({}),
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
    realtime: { publish: vi.fn(), recheck: vi.fn(), recheckAll: vi.fn() },
    liveTv: {
      service: createLiveTvService({ store: held.store, routes, fetcher: vi.fn() }),
      relay: createLiveRelay(),
      iptvOrg: createIptvOrgCatalogue(Date.now, vi.fn()),
      routes,
      ...transcoding,
    },
    ...(mayStart === undefined
      ? {}
      : {
          profiles: createMemoryProfileService(),
          screenTime: {
            store: createMemoryScreenTimeStore(),
            clock: {
              mayStart,
              standingNow: vi.fn(),
              changed: vi.fn(),
              today: () => '2026-12-16',
              giveTime: vi.fn(),
            },
          },
        }),
  });

  held.store.readChannel = () => Promise.resolve(channel);
  held.store.listChannels = () => Promise.resolve([channel]);

  return {
    held,
    administrator: signedInApp(app, { auth, store, permissions, isAdministrator: true }),
    viewer: signedInApp(app, { auth, store, permissions }),
  };
};

const patch = (body: object) => ({
  method: 'PATCH',
  headers: { 'content-type': 'application/json', origin: TEST_ORIGIN },
  body: JSON.stringify(body),
});

describe('changing a live TV source', () => {
  it('renames it for an administrator', async () => {
    const { administrator, held } = build();
    const answer = await administrator.request(
      `${TEST_ORIGIN}/api/live/sources/${SOURCE.id}`,
      patch({ name: 'World news' }),
    );

    expect(answer.status).toBe(200);
    expect(await answer.json()).toMatchObject({ id: SOURCE.id, name: 'World news' });
    expect(held.changes[0]).toEqual({ name: 'World news' });
  });

  it('refuses an address it cannot read, with its code', async () => {
    const { administrator } = build();
    const answer = await administrator.request(
      `${TEST_ORIGIN}/api/live/sources/${SOURCE.id}`,
      patch({ address: 'not an address' }),
    );

    expect(answer.status).toBe(400);
    expect(await answer.json()).toMatchObject({ code: 'error.live.thatAddressCannotBeRead' });
  });

  it('says there is no such source', async () => {
    const { administrator } = build();
    const answer = await administrator.request(
      `${TEST_ORIGIN}/api/live/sources/6b1f0000-0000-4000-8000-000000000009`,
      patch({ name: 'Gone' }),
    );

    expect(answer.status).toBe(404);
  });

  it('is only for administrators', async () => {
    const { viewer, held } = build();
    const answer = await viewer.request(
      `${TEST_ORIGIN}/api/live/sources/${SOURCE.id}`,
      patch({ name: 'World news' }),
    );

    expect(answer.status).toBe(403);
    expect(held.changes).toEqual([]);
  });
});

describe('a channel’s logo', () => {
  const logoSentAs = async (contentType: string | null, body: Uint8Array | string) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(
            body,
            contentType === null ? {} : { headers: { 'content-type': contentType } },
          ),
        ),
      ),
    );

    try {
      const { viewer } = build();

      return await viewer.request(`${TEST_ORIGIN}/api/live/channels/news/logo`);
    } finally {
      vi.unstubAllGlobals();
    }
  };

  it('serves a logo sent as an SVG, an icon or a bitmap, inside a sandbox', async () => {
    for (const type of ['image/svg+xml', 'image/jpg', 'image/x-icon', 'image/bmp']) {
      const answer = await logoSentAs(type, '<svg xmlns="http://www.w3.org/2000/svg"/>');

      expect(answer.status, type).toBe(200);
      expect(answer.headers.get('content-security-policy')).toContain('sandbox');
    }
  });

  it('serves a logo sent as a plain download by what its bytes are', async () => {
    const answer = await logoSentAs('application/octet-stream', '<svg xmlns="x"/>');

    expect(answer.status).toBe(200);
    expect(answer.headers.get('content-type')).toBe('image/svg+xml');
    expect(await answer.text()).toBe('<svg xmlns="x"/>');
  });

  it('refuses a plain download that is no picture, and a page', async () => {
    expect((await logoSentAs('application/octet-stream', '<html></html>')).status).toBe(404);
    expect((await logoSentAs('text/html', '<svg/>')).status).toBe(404);
  });
});

describe('watching a channel', () => {
  const PLAYING = '/api/live/session/5933577e48c1f086e38fc370/index.m3u8';

  const watch = async (
    transcoding: Pick<LiveTvOptions, 'joinTranscoded' | 'startTranscoded'>,
    answer: Response,
  ) => {
    const asked = vi.fn(() => Promise.resolve(answer));

    vi.stubGlobal('fetch', asked);

    try {
      const { viewer } = build(transcoding);
      const response = await viewer.request(
        `${TEST_ORIGIN}/api/live/channels/00000000-0000-4000-8000-000000000001/watch`,
        {
          method: 'POST',
          headers: { origin: TEST_ORIGIN },
        },
      );

      return { response, asked };
    } finally {
      vi.unstubAllGlobals();
    }
  };

  it('joins a channel already playing without asking its stream for anything', async () => {
    const startTranscoded = vi.fn(() => Promise.resolve(null));
    const { response, asked } = await watch(
      {
        joinTranscoded: () => Promise.resolve({ manifestUrl: PLAYING, others: 0 }),
        startTranscoded,
      },
      new Response(null, { status: 403 }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toStrictEqual({ manifestUrl: PLAYING });
    expect(asked).not.toHaveBeenCalled();
    expect(startTranscoded).not.toHaveBeenCalled();
  });

  it('says every stream is in use when the provider refuses while others of its channels play', async () => {
    const { response } = await watch(
      { joinTranscoded: () => Promise.resolve({ manifestUrl: null, others: 1 }) },
      new Response(null, { status: 403 }),
    );

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toMatchObject({
      code: 'error.live.everyStreamMayBeInUse',
    });
  });

  it('says the broadcaster refused it when none of its provider’s channels are playing', async () => {
    const { response } = await watch(
      { joinTranscoded: () => Promise.resolve({ manifestUrl: null, others: 0 }) },
      new Response(null, { status: 403 }),
    );

    await expect(response.json()).resolves.toMatchObject({
      code: 'error.live.theBroadcasterRefusedIt',
    });
  });

  it('asks the stream as before when the media service cannot say what is playing', async () => {
    const { response, asked } = await watch(
      { joinTranscoded: () => Promise.resolve(null) },
      new Response(null, { status: 403 }),
    );

    expect(asked).toHaveBeenCalled();
    await expect(response.json()).resolves.toMatchObject({
      code: 'error.live.theBroadcasterRefusedIt',
    });
  });

  it('asks the stream as before when asking the media service fails', async () => {
    const { response, asked } = await watch(
      { joinTranscoded: () => Promise.reject(new Error('The media service is down.')) },
      new Response(null, { status: 403 }),
    );

    expect(asked).toHaveBeenCalled();
    await expect(response.json()).resolves.toMatchObject({
      code: 'error.live.theBroadcasterRefusedIt',
    });
  });

  it('asks the stream as before when asking the media service throws before it answers', async () => {
    const { response, asked } = await watch(
      {
        joinTranscoded: () => {
          throw new Error('The media service could not be asked.');
        },
      },
      new Response(null, { status: 403 }),
    );

    expect(asked).toHaveBeenCalled();
    await expect(response.json()).resolves.toMatchObject({
      code: 'error.live.theBroadcasterRefusedIt',
    });
  });

  it('starts a channel that is not playing yet', async () => {
    const { response } = await watch(
      {
        joinTranscoded: () => Promise.resolve({ manifestUrl: null, others: 0 }),
        startTranscoded: () => Promise.resolve(PLAYING),
      },
      new Response('not a playlist', { status: 200, headers: { 'content-type': 'video/mp2t' } }),
    );

    await expect(response.json()).resolves.toStrictEqual({ manifestUrl: PLAYING });
  });
});

describe('an Xtream provider’s categories', () => {
  const LOGIN = { address: 'http://line.example.com', username: 'someone', password: 'secret' };

  const post = (body: object) => ({
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: TEST_ORIGIN },
    body: JSON.stringify(body),
  });

  it('are only for administrators', async () => {
    const { viewer } = build();

    const before = await viewer.request(`${TEST_ORIGIN}/api/live/xtream/categories`, post(LOGIN));
    const after = await viewer.request(`${TEST_ORIGIN}/api/live/sources/${SOURCE.id}/categories`);

    expect(before.status).toBe(403);
    expect(after.status).toBe(403);
  });

  it('say why the provider could not be read', async () => {
    const { administrator } = build();

    const response = await administrator.request(
      `${TEST_ORIGIN}/api/live/xtream/categories`,
      post(LOGIN),
    );

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toMatchObject({
      code: 'server.live.theProviderCouldNotBeReached',
    });
  });

  it('refuse a login with no password', async () => {
    const { administrator } = build();

    const response = await administrator.request(
      `${TEST_ORIGIN}/api/live/xtream/categories`,
      post({ ...LOGIN, password: '' }),
    );

    expect(response.status).toBe(400);
  });

  it('are nothing for a source with no Xtream login', async () => {
    const { administrator } = build();

    const response = await administrator.request(
      `${TEST_ORIGIN}/api/live/sources/${SOURCE.id}/categories`,
    );

    expect(response.status).toBe(404);
  });
});

describe('reading a live channel’s files', () => {
  it('names who is reading, so a channel they leave is never stopped under somebody else', async () => {
    const readTranscoded = vi.fn(() => Promise.resolve(null));
    const { viewer } = build({ readTranscoded });

    await viewer.request(`${TEST_ORIGIN}/api/live/session/5933577e48c1f086e38fc370/index.m3u8`, {
      headers: { origin: TEST_ORIGIN },
    });

    expect(readTranscoded).toHaveBeenCalledWith(
      '5933577e48c1f086e38fc370',
      'index.m3u8',
      expect.stringMatching(/^.+:/u),
    );
  });
});

describe('watching an Xtream provider’s channels', () => {
  const XTREAM = aStoredLiveSource({
    kind: 'xtream',
    address: 'http://line.example.com',
    xtream: {
      username: 'someone',
      password: 'secret',
      categoryIds: null,
      account: { status: 'active', expiresAt: null, maxConnections: 2, activeConnections: null },
    },
  });

  const ON_XTREAM: StoredLiveChannel = {
    ...CHANNEL,
    sourceId: XTREAM.id,
    streamUrl: 'http://line.example.com/live/someone/secret/11.ts',
  };

  const CHANNEL_ID = '00000000-0000-4000-8000-000000000001';

  const post = (body?: object) => ({
    method: 'POST',
    headers: {
      origin: TEST_ORIGIN,
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  it('refuses a channel for adults to somebody with an age limit, and leaves it out of the guide', async () => {
    const adult = { ...ON_XTREAM, isAdult: true };
    const { viewer } = build({}, { source: XTREAM, channel: adult, maximumAge: 12 });

    const watched = await viewer.request(
      `${TEST_ORIGIN}/api/live/channels/${CHANNEL_ID}/watch`,
      post(),
    );
    const guide = await viewer.request(`${TEST_ORIGIN}/api/live/guide`);

    expect(watched.status).toBe(403);
    await expect(watched.json()).resolves.toMatchObject({
      code: 'error.live.thatChannelIsForAdults',
    });
    await expect(guide.json()).resolves.toMatchObject({ channels: [] });
  });

  it('starts no channel or recording for a profile whose screen time is up or whose bedtime it is', async () => {
    const mayStart = vi.fn<ScreenTimeClock['mayStart']>(() => Promise.resolve('bedtime'));
    const { viewer } = build({}, { source: XTREAM, channel: ON_XTREAM, mayStart });

    const watched = await viewer.request(
      `${TEST_ORIGIN}/api/live/channels/${CHANNEL_ID}/watch`,
      post(),
    );
    const caughtUp = await viewer.request(
      `${TEST_ORIGIN}/api/live/channels/${CHANNEL_ID}/recordings/watch`,
      post({ startsAt: '2026-11-04T09:00:00.000Z', endsAt: '2026-11-04T10:00:00.000Z' }),
    );

    expect(watched.status).toBe(403);
    await expect(watched.json()).resolves.toMatchObject({ code: 'error.playback.itIsBedtime' });
    expect(caughtUp.status).toBe(403);
    expect(mayStart).toHaveBeenCalledWith(expect.any(String), null, 'video', ON_XTREAM.id);
  });

  it('says every stream is in use when Valence already plays as many from the provider as it allows', async () => {
    const joinTranscoded = vi.fn(() => Promise.resolve({ manifestUrl: null, others: 2 }));
    const { viewer } = build({ joinTranscoded }, { source: XTREAM, channel: ON_XTREAM });

    const response = await viewer.request(
      `${TEST_ORIGIN}/api/live/channels/${CHANNEL_ID}/watch`,
      post({ leaving: { channelId: CHANNEL_ID } }),
    );

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toMatchObject({
      code: 'error.live.count.allStreamsAreInUse',
      values: { count: 2 },
    });
    expect(joinTranscoded).toHaveBeenCalledWith(
      ON_XTREAM,
      2,
      ON_XTREAM.streamUrl,
      expect.stringMatching(/^.+:/u),
    );
  });

  it('starts a channel asked for twice at once only once, and gives both the same playlist', async () => {
    const SESSION = '/api/live/session/5933577e48c1f086e38fc370/index.m3u8';
    let isPlaying = false;
    const startTranscoded = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          setTimeout(() => {
            isPlaying = true;
            resolve(SESSION);
          }, 50);
        }),
    );

    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response('ts', { status: 200, headers: { 'content-type': 'video/mp2t' } }),
        ),
      ),
    );

    try {
      const { viewer } = build(
        {
          joinTranscoded: () =>
            Promise.resolve(
              isPlaying ? { manifestUrl: SESSION, others: 1 } : { manifestUrl: null, others: 0 },
            ),
          startTranscoded,
        },
        { source: XTREAM, channel: ON_XTREAM },
      );
      const ask = () =>
        viewer.request(`${TEST_ORIGIN}/api/live/channels/${CHANNEL_ID}/watch`, post());

      const [first, second] = await Promise.all([ask(), ask()]);

      await expect(first.json()).resolves.toStrictEqual(await second.json());
      expect(startTranscoded).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('plays a channel the provider sends as HLS through the media service, not the relay', async () => {
    const startTranscoded = vi.fn(() =>
      Promise.resolve('/api/live/session/5933577e48c1f086e38fc370/index.m3u8'),
    );
    const hls = { ...ON_XTREAM, streamUrl: 'http://line.example.com/live/someone/secret/11.m3u8' };

    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response('#EXTM3U\n#EXT-X-TARGETDURATION:2\n#EXTINF:2,\nsegment0.ts\n', {
            status: 200,
            headers: { 'content-type': 'application/vnd.apple.mpegurl' },
          }),
        ),
      ),
    );

    try {
      const { viewer } = build(
        {
          joinTranscoded: () => Promise.resolve({ manifestUrl: null, others: 0 }),
          startTranscoded,
        },
        { source: XTREAM, channel: hls },
      );
      const response = await viewer.request(
        `${TEST_ORIGIN}/api/live/channels/${CHANNEL_ID}/watch`,
        post(),
      );

      await expect(response.json()).resolves.toStrictEqual({
        manifestUrl: '/api/live/session/5933577e48c1f086e38fc370/index.m3u8',
      });
      expect(startTranscoded).toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('has nothing to catch up on for a channel that keeps no archive', async () => {
    const { viewer } = build({}, { source: XTREAM, channel: ON_XTREAM });

    const listed = await viewer.request(
      `${TEST_ORIGIN}/api/live/channels/${CHANNEL_ID}/recordings`,
    );
    const watched = await viewer.request(
      `${TEST_ORIGIN}/api/live/channels/${CHANNEL_ID}/recordings/watch`,
      post({ startsAt: '2026-11-04T09:00:00.000Z', endsAt: '2026-11-04T10:00:00.000Z' }),
    );

    expect(listed.status).toBe(404);
    expect(watched.status).toBe(404);
    await expect(watched.json()).resolves.toMatchObject({
      code: 'error.live.thatChannelHasNothingToCatchUpOn',
    });
  });

  it('asks the provider about an account only for administrators', async () => {
    const { viewer } = build({}, { source: XTREAM, channel: ON_XTREAM });

    const response = await viewer.request(`${TEST_ORIGIN}/api/live/sources/${XTREAM.id}/account`);

    expect(response.status).toBe(403);
  });
});
