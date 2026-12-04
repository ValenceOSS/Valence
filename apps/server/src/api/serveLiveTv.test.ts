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

const build = (transcoding: Pick<LiveTvOptions, 'joinTranscoded' | 'startTranscoded'> = {}) => {
  const { auth, settings, store } = createMemoryAuth();
  const permissions = createMemoryPermissionService();
  const held = aLiveTvStore(SOURCE);
  const routes = createLiveRoutes('');

  const app = createApp({
    auth,
    settings,
    permissions,
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    library: createMemoryLibraryService(),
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
  });

  held.store.readChannel = () => Promise.resolve(CHANNEL);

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
