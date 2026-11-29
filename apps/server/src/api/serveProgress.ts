import { nameTheDevice } from '@ValenceCore/functions/nameTheDevice';
import { deviceOfRequest } from '@ValenceServer/devices/deviceOfRequest';
import {
  listProgressRoute,
  recordProgressRoute,
  forgetProgressRoute,
  dismissProgressRoute,
  restoreProgressRoute,
} from '@ValenceServer/routes/ProgressRoute';
import { watchedBetween } from '@ValenceServer/progress/accumulateWatchTime';
import { asTheServer } from '@ValenceServer/visibility/asTheServer';
import { hasWatchedToTheEnd } from '@ValenceContracts/schemas/WatchProgress';
import type { AppContext } from '@ValenceServer/api/AppContext';
import type { OpenAPIHono } from '@hono/zod-openapi';
import { refuse } from '@ValenceI18n/refuse';

const ANNOUNCES_AT_MOST_EVERY_MS = 15_000;

/**
 * Registers the progress endpoints. Each change to where a viewer has got to is announced to every
 * device they are on, so a front page open on one catches up with a player on another; a player
 * saves its place every few seconds, so a run of them is announced at most once in a while, the
 * last always among them.
 *
 * @param app - The application to register them on.
 * @param context - What they are answered with.
 */
const serveProgress = (app: OpenAPIHono, context: AppContext): void => {
  const { library, progress, history, segments, readProfileId, realtime } = context;
  const lastAnnounced = new Map<string, number>();
  const waiting = new Set<string>();

  const announce = (profileId: string): void => {
    if (realtime === undefined || waiting.has(profileId)) {
      return;
    }

    const tell = () => {
      waiting.delete(profileId);
      lastAnnounced.set(profileId, Date.now());
      realtime.publish(
        'watching',
        { changed: true },
        { kind: 'profiles', profileIds: [profileId] },
      );
    };
    const wait = (lastAnnounced.get(profileId) ?? 0) + ANNOUNCES_AT_MOST_EVERY_MS - Date.now();

    if (wait <= 0) {
      tell();

      return;
    }

    waiting.add(profileId);
    setTimeout(tell, wait).unref();
  };

  const whatIsWatched = async (asked: string) => {
    const copy = await library.getMedia(asked);

    if (copy === null) {
      return null;
    }

    const parentId = copy.parentId ?? null;
    const isACopyFromElsewhere =
      parentId !== null &&
      (copy.extraKind ?? null) === null &&
      ((await library.list(asTheServer)).find((shelf) => shelf.id === copy.libraryId)
        ?.linkedServerId ?? null) !== null;

    if (!isACopyFromElsewhere) {
      return { mediaId: asked, item: copy, copyId: null };
    }

    return { mediaId: parentId, item: (await library.getMedia(parentId)) ?? copy, copyId: asked };
  };

  app.openapi(listProgressRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    return context.json({ progress: await progress.list(profileId) }, 200);
  });

  app.openapi(recordProgressRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    const found = await whatIsWatched(context.req.valid('param').mediaId);

    if (found === null) {
      return context.json(refuse('error.common.noSuchMediaItem'), 404);
    }

    const { mediaId, item, copyId } = found;

    if ((item.extraKind ?? null) !== null) {
      return context.body(null, 204);
    }

    const report = context.req.valid('json');
    const durationSeconds =
      item.durationSeconds > 0 ? item.durationSeconds : report.durationSeconds;
    const isFinished = hasWatchedToTheEnd(
      report.positionSeconds,
      durationSeconds,
      await segments.list(mediaId),
    );

    const before = await progress.read(profileId, mediaId);
    const at = new Date();

    const secondsWatched =
      before === null
        ? 0
        : watchedBetween(
            {
              positionSeconds: before.positionSeconds,
              atMs: Date.parse(before.updatedAt),
              isPlaying: true,
            },
            { positionSeconds: report.positionSeconds, atMs: at.getTime(), isPlaying: true },
          );

    await progress.record(profileId, {
      mediaId,
      ...report,
      durationSeconds,
      isFinished,
      copyId,
    });

    if (history !== undefined) {
      await history.record(profileId, mediaId, {
        at,
        secondsWatched,
        isFinished,
        deviceLabel: nameTheDevice(deviceOfRequest(context.req.raw.headers).identity).message,
      });
    }

    announce(profileId);

    return context.body(null, 204);
  });

  app.openapi(forgetProgressRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    const asked = context.req.valid('param').mediaId;

    await progress.forget(profileId, (await whatIsWatched(asked))?.mediaId ?? asked);
    announce(profileId);

    return context.body(null, 204);
  });

  app.openapi(dismissProgressRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    const found = await whatIsWatched(context.req.valid('param').mediaId);

    if (found === null) {
      return context.json(refuse('error.common.noSuchMediaItem'), 404);
    }

    await progress.dismiss(profileId, found.mediaId);
    announce(profileId);

    return context.body(null, 204);
  });

  app.openapi(restoreProgressRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    const asked = context.req.valid('param').mediaId;

    await progress.restore(profileId, (await whatIsWatched(asked))?.mediaId ?? asked);
    announce(profileId);

    return context.body(null, 204);
  });
};

export { serveProgress };
