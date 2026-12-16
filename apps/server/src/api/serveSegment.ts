import { markersOf } from '@ValenceServer/segments/markersOf';
import { withOverride } from '@ValenceServer/segments/withOverride';
import type { Override } from '@ValenceServer/segments/withOverride';
import {
  clearSegmentMarkerRoute,
  listChaptersRoute,
  listSegmentMarkersRoute,
  listSegmentsRoute,
  setSegmentMarkerRoute,
} from '@ValenceServer/routes/SegmentRoute';
import type { SegmentKind } from '@ValenceContracts/schemas/MediaSegment';
import { registerMusicRoutes } from '@ValenceServer/music/registerMusicRoutes';
import { registerVideoDeviceRoutes } from '@ValenceServer/video/registerVideoDeviceRoutes';
import { registerReencodeRoutes } from '@ValenceServer/reencode/registerReencodeRoutes';
import { registerPreTranscodingRoutes } from '@ValenceServer/preTranscoding/registerPreTranscodingRoutes';
import type { AppContext } from '@ValenceServer/api/AppContext';
import type { OpenAPIHono } from '@hono/zod-openapi';
import { refuse } from '@ValenceI18n/refuse';
import { screenTimeRefusalFor } from '@ValenceServer/screenTime/screenTimeRefusalFor';

/**
 * Registers the segment endpoints.
 *
 * @param app - The application to register them on.
 * @param context - What they are answered with.
 */
const serveSegment = (app: OpenAPIHono, context: AppContext): void => {
  const {
    library,
    segments,
    music,
    videoDevices,
    reencodes,
    onReencodeQueued,
    preTranscoding,
    requires,
    viewerOf,
    peerRequests,
    readAccount,
    recordAudit,
    everyRequest,
    screenTimeClock,
  } = context;

  app.openapi(listSegmentsRoute, async (context) => {
    const { mediaId } = context.req.valid('param');

    if ((await library.getMedia(mediaId)) === null) {
      return context.json(refuse('error.common.noSuchMediaItem'), 404);
    }

    return context.json({ segments: await segments.list(mediaId) }, 200);
  });

  const mayMark = (headers: Headers): Promise<boolean> => requires(headers, 'media.override');

  /**
   * Sets, turns off or clears one kind of stretch by hand on an item, or on every file of its season
   * the stretch fits in.
   *
   * @param mediaId - The item.
   * @param kind - The kind of stretch.
   * @param override - What to mark.
   * @param isWholeSeason - Whether every file of the item's season is marked alike.
   * @returns How many files were marked.
   */
  const mark = async (
    mediaId: string,
    kind: SegmentKind,
    override: Override,
    isWholeSeason: boolean,
  ): Promise<number> => {
    const season = await segments.seasonOf(mediaId);
    const files = isWholeSeason ? season : season.slice(0, 1);
    let marked = 0;

    for (const file of files) {
      const fits =
        typeof override === 'string' ||
        override.endSeconds <= ((await library.getMedia(file))?.durationSeconds ?? 0) + 1;

      if (fits) {
        await segments.replace(file, withOverride(await segments.held(file), kind, override));
        marked += 1;
      }
    }

    return marked;
  };

  app.openapi(listSegmentMarkersRoute, async (context) => {
    const { mediaId } = context.req.valid('param');

    if (!(await mayMark(context.req.raw.headers))) {
      return context.json(refuse('common.thatIsForAdministrators'), 404);
    }

    if ((await library.getMedia(mediaId)) === null) {
      return context.json(refuse('error.common.noSuchMediaItem'), 404);
    }

    return context.json({ markers: markersOf(await segments.held(mediaId)), files: 1 }, 200);
  });

  app.openapi(setSegmentMarkerRoute, async (context) => {
    const { mediaId, kind } = context.req.valid('param');
    const { span, isWholeSeason } = context.req.valid('json');

    if (!(await mayMark(context.req.raw.headers))) {
      return context.json(refuse('common.thatIsForAdministrators'), 404);
    }

    const media = await library.getMedia(mediaId);

    if (media === null) {
      return context.json(refuse('error.common.noSuchMediaItem'), 404);
    }

    if (span !== null && span.endSeconds > media.durationSeconds + 1) {
      return context.json(refuse('error.segments.thatRunsPastTheEnd'), 400);
    }

    const files = await mark(mediaId, kind, span ?? 'turnedOff', isWholeSeason);

    return context.json({ markers: markersOf(await segments.held(mediaId)), files }, 200);
  });

  app.openapi(clearSegmentMarkerRoute, async (context) => {
    const { mediaId, kind } = context.req.valid('param');
    const { wholeSeason } = context.req.valid('query');

    if (!(await mayMark(context.req.raw.headers))) {
      return context.json(refuse('common.thatIsForAdministrators'), 404);
    }

    if ((await library.getMedia(mediaId)) === null) {
      return context.json(refuse('error.common.noSuchMediaItem'), 404);
    }

    const files = await mark(mediaId, kind, 'cleared', wholeSeason === 'true');

    return context.json({ markers: markersOf(await segments.held(mediaId)), files }, 200);
  });

  app.openapi(listChaptersRoute, async (context) => {
    const { mediaId } = context.req.valid('param');

    if ((await library.getMedia(mediaId)) === null) {
      return context.json(refuse('error.common.noSuchMediaItem'), 404);
    }

    return context.json({ chapters: await segments.chapters(mediaId) }, 200);
  });

  if (music !== undefined) {
    registerMusicRoutes(app, {
      viewerOf,
      music,
      requires,
      peerOf: (headers) => peerRequests.get(headers),
      everyRequest,
      refusalToPlay: (viewer, trackId) =>
        screenTimeRefusalFor(
          screenTimeClock,
          viewer.kind === 'account' ? viewer.profileId : null,
          null,
          'music',
          trackId,
        ),
    });
  }

  if (videoDevices !== undefined) {
    registerVideoDeviceRoutes(app, { viewerOf, devices: videoDevices });
  }

  if (reencodes !== undefined) {
    registerReencodeRoutes(app, {
      reencodes,
      requires,
      accountOf: async (headers) => (await readAccount(headers))?.id ?? null,
      ...(onReencodeQueued === undefined ? {} : { onQueued: onReencodeQueued }),
    });
  }

  if (preTranscoding !== undefined) {
    registerPreTranscodingRoutes(app, {
      preTranscoding,
      requires,
      accountOf: async (headers) => (await readAccount(headers))?.id ?? null,
      recordAudit,
    });
  }
};

export { serveSegment };
