import { canonicalIdOf } from '@ValenceServer/visibility/canonicalIdOf';
import { refuseWith } from '@ValenceI18n/refuseWith';
import { qualityUnderCeiling } from '@ValenceContracts/functions/qualityUnderCeiling';
import type { QualityStepId } from '@ValenceContracts/schemas/QualityStep';
import { streamsOf } from '@ValenceServer/streams/streamsOf';
import { underTheCeiling } from '@ValenceServer/streams/underTheCeiling';
import type { PreviewRead, StartedSession } from '@ValenceServer/playback/PlaybackService';
import {
  explainRoute,
  startRoute,
  sessionFileRoute,
  castRoute,
  castFileRoute,
  directFileRoute,
  trickplayRoute,
  trickplayFileRoute,
  frameRoute,
  stopRoute,
  heartbeatRoute,
  beginRoute,
  problemRoute,
  noteRoute,
} from '@ValenceServer/routes/PlaybackRoute';
import { describeTheStart } from '@ValenceServer/playback/describeTheStart';
import { describeTheNote } from '@ValenceServer/playback/describeTheNote';
import { SHARE_COOKIE } from '@ValenceServer/sharing/createShareGate';
import { getCookie } from 'hono/cookie';
import type { AppContext } from '@ValenceServer/api/AppContext';
import { describePlaybackMode } from '@ValenceContracts/functions/describePlaybackMode';
import { reasonsOfPlan } from '@ValenceServer/statistics/reasonsOfPlan';
import { nameTheClient } from '@ValenceCore/functions/nameTheClient';
import { deviceOfRequest } from '@ValenceServer/devices/deviceOfRequest';
import type { OpenAPIHono } from '@hono/zod-openapi';
import { refuse } from '@ValenceI18n/refuse';
import { screenTimeRefusalFor } from '@ValenceServer/screenTime/screenTimeRefusalFor';
import { ClientKindSchema } from '@ValenceContracts/schemas/ClientKind';
import { CLIENT_KIND_HEADER } from '@ValenceContracts/constants/CLIENT_KIND_HEADER';
import { say } from '@ValenceI18n/say';
import { createRateLimiter } from '@ValenceServer/linking/createRateLimiter';
import { createDirectTickets } from '@ValenceServer/linking/content/createDirectTickets';
import { PLAYBACK_PROBLEMS } from '@ValenceContracts/schemas/PlaybackProblem';
import { PLAYBACK_STOPPED_IN_THE_LOG } from '@ValenceContracts/constants/PLAYBACK_STOPPED_IN_THE_LOG';

const READIED_FOR_MS = 10 * 60 * 1000;

const REPORTS_AT_MOST = 20;

const REPORTS_WITHIN_MS = 10 * 60 * 1000;

const NOTES_AT_MOST = 60;

const TRICKPLAY_CACHING = 'private, max-age=86400';

/**
 * Registers the playback endpoints.
 *
 * @param app - The application to register them on.
 * @param context - What they are answered with.
 */
const servePlayback = (app: OpenAPIHono, context: AppContext): void => {
  const {
    library,
    playback,
    presence,
    shares,
    shareSessions,
    playbackSessions,
    forwardedFileHeaders,
    neverKeep,
    readProfileId,
    screenTimeClock,
    isTheSessionOfWhoeverIsAsking,
    isTheDeviceOfWhoeverIsAsking,
    streamLimitOf,
    readAccount,
    settings,
    statistics,
    telemetry,
    log,
    streaming,
    requires,
  } = context;

  const mayNotPlayFromSources = async (mediaId: string, headers: Headers): Promise<boolean> =>
    streaming !== null &&
    (await streaming.isStreamed(mediaId)) &&
    !(await requires(headers, 'sources.play'));
  const mayReport = createRateLimiter({ most: REPORTS_AT_MOST, withinMs: REPORTS_WITHIN_MS });
  const mayNote = createRateLimiter({ most: NOTES_AT_MOST, withinMs: REPORTS_WITHIN_MS });
  const castTickets = createDirectTickets<{ sessionId: string }>();

  /**
   * The quality to play at under the asker's limit: what they asked for where it is within it, the
   * limit where it is above it or where they asked for the file as it is.
   *
   * @param asked - The quality asked for, if any.
   * @param limit - The limit they stream under, if any.
   * @returns The quality to play at, or nothing for the file as it is.
   */
  const withinQuality = (
    asked: QualityStepId | undefined,
    limit: { maxQuality: QualityStepId | null } | null,
  ): QualityStepId | undefined =>
    limit === null || limit.maxQuality === null
      ? asked
      : qualityUnderCeiling(asked, limit.maxQuality);

  const limitOf = streamLimitOf;

  app.openapi(explainRoute, async (context) => {
    const { mediaId } = context.req.valid('param');
    const { deviceProfile, requestedQuality, audioLanguage } = context.req.valid('json');

    const limit = await limitOf(context.req.raw.headers);
    const explanation = await playback.explain(
      mediaId,
      underTheCeiling(deviceProfile, limit?.maxBitrateKbps ?? null),
      withinQuality(requestedQuality, limit),
      audioLanguage,
    );

    if (explanation === null) {
      return context.json(refuse('error.common.noSuchMediaItem'), 404);
    }

    return context.json(explanation, 200);
  });

  const readiedAhead = new Map<
    string,
    {
      mediaId: string;
      session: StartedSession;
      clientId: string | undefined;
      startedBy: string | null;
      atMs: number;
    }
  >();

  /**
   * Counts a session as playing: a play in the statistics, and the device shown playing it.
   *
   * @param headers - The request of whoever is playing it.
   * @param mediaId - What is playing.
   * @param session - The session playing it.
   * @param clientId - The device playing it.
   * @param startedBy - The profile playing it.
   */
  const announce = async (
    headers: Headers,
    mediaId: string,
    session: StartedSession,
    clientId: string | undefined,
    startedBy: string | null,
  ): Promise<void> => {
    void statistics
      .recordPlay({
        profileId: startedBy,
        mediaItemId: mediaId,
        mode: describePlaybackMode(session.plan),
        reasons: reasonsOfPlan(session.plan),
        client: nameTheClient(deviceOfRequest(headers).identity).message,
      })
      .catch(() => null);

    const kind = ClientKindSchema.safeParse(headers.get(CLIENT_KIND_HEADER));

    telemetry.notePlayback(kind.success ? kind.data : 'browser', clientId ?? session.sessionId);

    const isTheirOwnDevice = await isTheDeviceOfWhoeverIsAsking(headers, clientId);

    if (clientId !== undefined && isTheirOwnDevice) {
      const item = await library.getMedia(mediaId);

      if (item !== null) {
        presence.startPlayback(clientId, {
          mediaId,
          mediaTitle: item.title,
          seriesTitle: item.metadata.seriesTitle ?? null,
          seasonNumber: item.metadata.seasonNumber ?? null,
          episodeNumber: item.metadata.episodeNumber ?? null,
          hasPoster: item.metadata.hasPoster,
          hasBackdrop: item.metadata.hasBackdrop,
          mode: session.delivery.kind === 'direct' ? 'direct' : 'transcode',
          reuse: session.reuse,
          hardware: session.hardware ?? null,
          transcoderSessionId: session.delivery.kind === 'hls' ? session.sessionId : null,
          plan: session.plan,
        });
      }
    }
  };

  app.openapi(startRoute, async (context) => {
    const { mediaId } = context.req.valid('param');
    const {
      deviceProfile,
      clientId,
      startSeconds,
      audioStreamIndex,
      requestedQuality,
      subtitleStreamIndex,
      burnInSubtitleId,
      isAdaptive,
      converted,
      isCast,
      picksItsOwnSound,
      isReadiedAhead,
      startedBecause,
      refusedOrigins,
      audioLanguage,
    } = context.req.valid('json');

    if (await mayNotPlayFromSources(mediaId, context.req.raw.headers)) {
      return context.json(
        { ...refuse('error.streams.youMayNotPlayFilmsFrom'), problem: 'unreadable' as const },
        403,
      );
    }

    const overScreenTime =
      isReadiedAhead === true
        ? null
        : await screenTimeRefusalFor(
            screenTimeClock,
            await readProfileId(context.req.raw.headers),
            clientId ?? null,
            'video',
            mediaId,
          );

    if (overScreenTime !== null) {
      return context.json({ ...overScreenTime, problem: 'stopped' as const }, 403);
    }

    const limit = await limitOf(context.req.raw.headers);

    if (
      limit !== null &&
      limit.maxStreams !== null &&
      streamsOf(presence.list(), limit.accountId, clientId) >= limit.maxStreams
    ) {
      return context.json(
        {
          ...refuse('error.playback.thisAccountIsAlreadyStreaming', {
            count: limit.maxStreams.toString(),
          }),
          problem: 'tooManyStreams' as const,
        },
        429,
      );
    }

    const outcome = await playback.start(
      mediaId,
      underTheCeiling(deviceProfile, limit?.maxBitrateKbps ?? null),
      startSeconds ?? 0,
      audioStreamIndex,
      withinQuality(requestedQuality, limit),
      clientId,
      subtitleStreamIndex,
      isAdaptive,
      converted,
      burnInSubtitleId,
      isCast,
      picksItsOwnSound,
      refusedOrigins,
      audioLanguage,
      limit?.maxQuality ?? undefined,
    );

    if (outcome.kind === 'notFound') {
      return context.json(
        { ...refuse('error.common.noSuchMediaItem'), problem: 'missing' as const },
        404,
      );
    }

    if (outcome.kind === 'unsupported') {
      return context.json(
        { ...refuseWith(outcome.reason), problem: 'unconvertible' as const },
        422,
      );
    }

    if (outcome.kind === 'failed') {
      return context.json({ ...refuseWith(outcome.reason), problem: outcome.problem }, 500);
    }

    log?.info(
      'playback',
      describeTheStart({
        startSeconds: startSeconds ?? 0,
        mode: describePlaybackMode(outcome.session.plan),
        client: nameTheClient(deviceOfRequest(context.req.raw.headers).identity).message,
        startedBecause,
      }),
      { context: { mediaId, sessionId: outcome.session.sessionId } },
    );

    const openedBy = getCookie(context, SHARE_COOKIE);

    if (openedBy !== undefined && shares !== undefined && shareSessions !== undefined) {
      const held = await shares.resolve(openedBy);

      if (held !== null) {
        shareSessions.claim(outcome.session.sessionId, held.id);
      }
    }

    const startedBy = await readProfileId(context.req.raw.headers);

    if (startedBy !== null) {
      playbackSessions?.claim(outcome.session.sessionId, startedBy);
    }

    if (isReadiedAhead === true) {
      readiedAhead.set(outcome.session.sessionId, {
        mediaId,
        session: outcome.session,
        clientId,
        startedBy,
        atMs: Date.now(),
      });
    } else {
      await announce(context.req.raw.headers, mediaId, outcome.session, clientId, startedBy);
    }

    return context.json(
      {
        ...outcome.session,
        hardware: undefined,
        playsEpisodesGapless: (await settings.read()).playsEpisodesGapless,
      },
      200,
    );
  });

  app.openapi(sessionFileRoute, async (context) => {
    const { sessionId, name } = context.req.valid('param');

    if (!(await isTheSessionOfWhoeverIsAsking(context.req.raw.headers, sessionId))) {
      return context.json(refuse('error.playback.thatSessionBelongsToSomebodyElse'), 403);
    }

    const file = await playback.readSessionFile(sessionId, name);

    if (file === null) {
      return context.json(refuse('error.playback.noSuchSessionOrSegment'), 404);
    }

    return context.body(file.body, 200, forwardedFileHeaders(file, neverKeep()));
  });

  app.openapi(castRoute, async (context) => {
    const { sessionId } = context.req.valid('param');

    if (!(await isTheSessionOfWhoeverIsAsking(context.req.raw.headers, sessionId))) {
      return context.json(refuse('error.playback.thatSessionBelongsToSomebodyElse'), 403);
    }

    const account = await readAccount(context.req.raw.headers);
    const ticket = castTickets.issue(
      { sessionId },
      account === null ? `session:${sessionId}` : `account:${account.id}`,
    );

    return context.json({ manifestUrl: `/api/playback/cast/${ticket}/index.m3u8` }, 200);
  });

  app.openapi(castFileRoute, async (context) => {
    const { ticket, name } = context.req.valid('param');
    const ticketed = castTickets.read(ticket);
    const file =
      ticketed === null ? null : await playback.readSessionFile(ticketed.sessionId, name);

    if (file === null) {
      return context.json(refuse('error.playback.noSuchSessionOrSegment'), 404);
    }

    return context.body(file.body, 200, forwardedFileHeaders(file, neverKeep()));
  });

  app.openapi(directFileRoute, async (context) => {
    const { mediaId } = context.req.valid('param');
    const { rendition } = context.req.valid('query');
    const range = context.req.header('range') ?? null;

    if (await mayNotPlayFromSources(mediaId, context.req.raw.headers)) {
      return context.json(refuse('error.streams.youMayNotPlayFilmsFrom'), 403);
    }

    const overScreenTime = await screenTimeRefusalFor(
      screenTimeClock,
      await readProfileId(context.req.raw.headers),
      null,
      'video',
      mediaId,
    );

    if (overScreenTime !== null) {
      return context.json({ ...overScreenTime, problem: 'stopped' as const }, 403);
    }

    const limit = await limitOf(context.req.raw.headers);

    if (limit !== null && !(await playback.fitsLimit(mediaId, rendition ?? null, limit))) {
      return context.json(refuse('error.playback.thatIsAboveTheQualityYou'), 403);
    }

    const file = await playback.readDirectFile(mediaId, range, rendition ?? null);

    if (file === null) {
      return context.json(refuse('error.common.noSuchMediaItem'), 404);
    }

    return context.body(file.body, file.status === 206 ? 206 : 200, forwardedFileHeaders(file));
  });

  app.openapi(trickplayRoute, async (context) => {
    const { mediaId } = context.req.valid('param');

    try {
      const thumbnails = await playback.trickplay(mediaId);

      if (thumbnails === null) {
        return context.json(refuse('error.common.noSuchMediaItem'), 404);
      }

      return context.json(thumbnails, 200);
    } catch {
      return context.json(refuse('error.playback.theThumbnailsCouldNotBeRendered'), 500);
    }
  });

  app.openapi(frameRoute, async (context) => {
    const { mediaId } = context.req.valid('param');
    const { seconds, width } = context.req.valid('query');

    const frame = await playback.readFrame(mediaId, seconds, width);

    if (frame === null) {
      return context.json(refuse('error.common.noFrameThere'), 404);
    }

    return context.body(frame, 200, {
      'content-type': 'image/jpeg',
      'cache-control': say('server.playback.publicMaxAge31536000Immutable'),
    });
  });

  app.get('/api/media/:mediaId/preview', async (context) => {
    const mediaId = context.req.param('mediaId');

    if (canonicalIdOf(mediaId) !== mediaId) {
      return context.json(refuse('error.common.noSuchItem'), 404);
    }

    const read = await playback
      .readPreview(mediaId, context.req.header('range') ?? null)
      .catch((): PreviewRead => ({ kind: 'absent' }));

    if (read.kind === 'pending') {
      return context.json({ status: 'generating' }, 202, { 'cache-control': 'no-store' });
    }

    if (read.kind === 'absent') {
      return context.json(refuse('error.playback.noPreviewYet'), 404);
    }

    return context.body(
      read.file.body,
      read.file.status === 206 ? 206 : 200,
      forwardedFileHeaders(read.file, { 'cache-control': 'public, max-age=86400' }),
    );
  });

  app.openapi(trickplayFileRoute, async (context) => {
    const { trickplayId, name } = context.req.valid('param');

    const file = await playback.readTrickplayFile(trickplayId, name);

    if (file === null) {
      return context.json(refuse('error.playback.noSuchThumbnails'), 404);
    }

    return context.body(file.body, 200, {
      'content-type': file.contentType,
      'cache-control': TRICKPLAY_CACHING,
    });
  });

  app.openapi(stopRoute, async (context) => {
    const { sessionId } = context.req.valid('param');
    const { clientId } = context.req.valid('query');

    if (!(await isTheDeviceOfWhoeverIsAsking(context.req.raw.headers, clientId))) {
      return context.json(refuse('error.common.thatIsNotYourDevice'), 403);
    }

    const stopped = await playback.stop(sessionId, clientId);

    const letGoBy = getCookie(context, SHARE_COOKIE);

    if (letGoBy !== undefined && shares !== undefined && shareSessions !== undefined) {
      const held = await shares.resolve(letGoBy);

      if (held !== null) {
        shareSessions.release(sessionId, held.id);
      }
    }

    const letGoByProfile = await readProfileId(context.req.raw.headers);

    if (letGoByProfile !== null) {
      playbackSessions?.release(sessionId, letGoByProfile);
    }

    if (!stopped) {
      return context.json(refuse('error.playback.noSuchSession'), 404);
    }

    return context.body(null, 204);
  });

  app.openapi(problemRoute, async (context) => {
    const { clientId } = context.req.valid('query');
    const report = context.req.valid('json');

    if (!(await isTheDeviceOfWhoeverIsAsking(context.req.raw.headers, clientId))) {
      return context.json(refuse('error.common.thatIsNotYourDevice'), 403);
    }

    const reporter = (await readAccount(context.req.raw.headers))?.id ?? 'nobody';

    if (!mayReport(reporter)) {
      return context.json(refuse('error.playback.tooManyProblemReports'), 429);
    }

    log?.warn(
      'playback',
      `${PLAYBACK_STOPPED_IN_THE_LOG}: error ${PLAYBACK_PROBLEMS[report.problem].code.toString()} (${report.problem})`,
      {
        detail: report.details,
        context: { mediaId: report.mediaId, sessionId: report.sessionId },
      },
    );

    return context.body(null, 204);
  });

  app.openapi(noteRoute, async (context) => {
    const { clientId } = context.req.valid('query');
    const note = context.req.valid('json');

    if (!(await isTheDeviceOfWhoeverIsAsking(context.req.raw.headers, clientId))) {
      return context.json(refuse('error.common.thatIsNotYourDevice'), 403);
    }

    const noter = (await readAccount(context.req.raw.headers))?.id ?? 'nobody';

    if (!mayNote(noter)) {
      return context.json(refuse('error.playback.tooManyNotes'), 429);
    }

    log?.info(
      'playback',
      describeTheNote(
        note,
        nameTheClient(deviceOfRequest(context.req.raw.headers).identity).message,
      ),
      note.kind === 'caughtUp'
        ? undefined
        : { context: { mediaId: note.mediaId, sessionId: note.sessionId } },
    );

    return context.body(null, 204);
  });

  app.openapi(heartbeatRoute, async (context) => {
    const { sessionId } = context.req.valid('param');
    const { clientId } = context.req.valid('query');
    const { isPlaying } = context.req.valid('json');

    if (!(await isTheDeviceOfWhoeverIsAsking(context.req.raw.headers, clientId))) {
      return context.json(refuse('error.common.thatIsNotYourDevice'), 403);
    }

    const known = await playback.heartbeat(sessionId, isPlaying);

    if (!known) {
      return context.json(refuse('error.playback.noSuchSession'), 404);
    }

    return context.body(null, 204);
  });

  app.openapi(beginRoute, async (context) => {
    const { sessionId } = context.req.valid('param');
    const { clientId } = context.req.valid('query');

    if (!(await isTheSessionOfWhoeverIsAsking(context.req.raw.headers, sessionId))) {
      return context.json(refuse('error.playback.thatSessionBelongsToSomebodyElse'), 403);
    }

    const readied = readiedAhead.get(sessionId);

    readiedAhead.delete(sessionId);

    for (const [id, held] of readiedAhead) {
      if (Date.now() - held.atMs > READIED_FOR_MS) {
        readiedAhead.delete(id);
      }
    }

    if (readied === undefined) {
      return context.json(refuse('error.playback.noSuchSession'), 404);
    }

    const overScreenTime = await screenTimeRefusalFor(
      screenTimeClock,
      readied.startedBy,
      clientId ?? readied.clientId ?? null,
      'video',
      readied.mediaId,
    );

    if (overScreenTime !== null) {
      await playback.stop(readied.session.sessionId);

      return context.json({ ...overScreenTime, problem: 'stopped' as const }, 403);
    }

    await announce(
      context.req.raw.headers,
      readied.mediaId,
      readied.session,
      clientId ?? readied.clientId,
      readied.startedBy,
    );

    return context.body(null, 204);
  });
};

export { servePlayback };
