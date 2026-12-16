import { z } from 'zod';
import { createPublicOnlyFetch } from '@ValenceServer/live/createPublicOnlyFetch';
import {
  followPodcastRoute,
  myPodcastsRoute,
  podcastProgressRoute,
  podcastShowRoute,
  searchPodcastsRoute,
  topPodcastsRoute,
  unfollowPodcastRoute,
} from '@ValenceServer/routes/PodcastRoute';
import { refuse } from '@ValenceI18n/refuse';
import { screenTimeRefusalFor } from '@ValenceServer/screenTime/screenTimeRefusalFor';
import type { OpenAPIHono } from '@hono/zod-openapi';
import type { AppContext } from '@ValenceServer/api/AppContext';
import type { ScreenTimeClock } from '@ValenceServer/screenTime/createScreenTimeClock';

const AudioQuerySchema = z.object({ url: z.string().url().max(2000) });

const PASSED_ON = ['content-type', 'content-length', 'content-range', 'accept-ranges'] as const;

/**
 * Serves podcasts: Apple's directory to search and its charts, the shows each profile follows, each
 * show's episodes with how far the profile is through them, and an episode whose sound is not served
 * securely played through the server, which a page served securely cannot play itself. How far a
 * profile is through an episode is noted for its screen time, and one whose time is up is refused
 * an episode played through the server.
 *
 * @param app - The app to add the routes to.
 * @param context - What the routes need.
 */
const servePodcasts = (
  app: OpenAPIHono,
  context: Pick<AppContext, 'podcasts' | 'readProfileId' | 'episodesHeard'> & {
    screenTimeClock?: Pick<ScreenTimeClock, 'mayStart'> | undefined;
  },
): void => {
  const { podcasts, readProfileId, screenTimeClock, episodesHeard } = context;

  if (podcasts === undefined) {
    return;
  }

  const nobody = refuse('error.common.nobodyIsSignedIn');
  const reach = createPublicOnlyFetch(fetch);

  app.openapi(searchPodcastsRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    return profileId === null
      ? context.json(nobody, 401)
      : context.json(
          { shows: await podcasts.search(profileId, context.req.valid('query').query) },
          200,
        );
  });

  app.openapi(topPodcastsRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);
    const { page, genre } = context.req.valid('query');

    return profileId === null
      ? context.json(nobody, 401)
      : context.json(await podcasts.top(profileId, page, genre), 200);
  });

  app.openapi(myPodcastsRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    return profileId === null
      ? context.json(nobody, 401)
      : context.json(await podcasts.mine(profileId), 200);
  });

  app.openapi(podcastShowRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    const show = await podcasts.show(profileId, context.req.valid('param').key);

    return show === null
      ? context.json(refuse('error.podcasts.thatShowCouldNotBeRead'), 404)
      : context.json(show, 200);
  });

  app.openapi(followPodcastRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    return (await podcasts.follow(profileId, context.req.valid('param').key))
      ? context.body(null, 204)
      : context.json(refuse('error.podcasts.thatShowCouldNotBeRead'), 404);
  });

  app.openapi(unfollowPodcastRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    await podcasts.unfollow(profileId, context.req.valid('param').key);

    return context.body(null, 204);
  });

  app.openapi(podcastProgressRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    const kept = context.req.valid('json');

    await podcasts.keepProgress(profileId, kept);

    if (!kept.isFinished && episodesHeard !== undefined) {
      const audioUrl = await podcasts
        .audioUrlOf(profileId, kept.showKey, kept.episodeKey)
        .catch(() => null);

      episodesHeard.heard(profileId, audioUrl ?? kept.episodeKey);
    }

    return context.body(null, 204);
  });

  app.get('/api/podcasts/audio', async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    const asked = AudioQuerySchema.safeParse({ url: context.req.query('url') });

    if (!asked.success) {
      return context.json(refuse('error.podcasts.thatEpisodeCannotBePlayed'), 400);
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

    const range = context.req.header('range');
    const answer = await reach(asked.data.url, {
      headers: range === undefined ? {} : { range },
      signal: context.req.raw.signal,
    }).catch(() => null);

    if (answer === null || answer.body === null || (!answer.ok && answer.status !== 206)) {
      return context.json(refuse('error.podcasts.thatEpisodeCannotBePlayed'), 502);
    }

    const headers = new Headers({ 'cache-control': 'no-store' });

    for (const name of PASSED_ON) {
      const value = answer.headers.get(name);

      if (value !== null) {
        headers.set(name, value);
      }
    }

    return new Response(answer.body, { status: answer.status, headers });
  });
};

export { servePodcasts };
