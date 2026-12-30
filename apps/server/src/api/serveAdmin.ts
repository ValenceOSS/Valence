import { isBookKind } from '@ValenceContracts/functions/isBookKind';
import { checkMusicBrainzServer } from '@ValenceServer/music/web/checkMusicBrainzServer';
import { musicBrainzReachability } from '@ValenceServer/music/web/musicBrainzReachability';
import { valenceUserAgent } from '@ValenceCore/network/valenceUserAgent';
import { isShownAsASession } from '@ValenceServer/presence/isShownAsASession';
import { stopPlayingOn } from '@ValenceServer/presence/stopPlayingOn';
import { SETTINGS_FOLD_WITHIN_MS } from '@ValenceServer/audit/SETTINGS_FOLD_WITHIN_MS';
import { nameTheClient } from '@ValenceCore/functions/nameTheClient';
import { nameTheDevice } from '@ValenceCore/functions/nameTheDevice';
import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { t } from '@ValenceI18n/t';
import { readLinkedAddress } from '@ValenceServer/linking/catalogue/readLinkedAddress';
import { findSayingWhy } from '@ValenceServer/sources/findSayingWhy';
import { registerSubtitleFindingRoutes } from '@ValenceServer/subtitles/finding/registerSubtitleFindingRoutes';
import { readStreamLimit } from '@ValenceServer/streams/readStreamLimit';
import { streamsOf } from '@ValenceServer/streams/streamsOf';
import type { StreamLimit } from '@ValenceContracts/schemas/StreamLimit';
import { asTheServer } from '@ValenceServer/visibility/asTheServer';
import {
  adminOverviewRoute,
  adminLogsRoute,
  adminLogHistogramRoute,
  adminLogFacetsRoute,
  adminJobStatsRoute,
  adminJobRunRoute,
  adminMeasureStorageRoute,
  adminTestHardwareRoute,
  adminTranscodeDevicesRoute,
  searchCatalogueRoute,
  adminSettingsRoute,
  adminSessionsRoute,
  adminWatchHistoryRoute,
  adminStopSessionRoute,
  adminPauseSessionRoute,
  adminMessageSessionRoute,
  adminResumeSessionRoute,
  adminJobDefinitionsRoute,
  adminRunJobRoute,
  adminCancelJobRoute,
  adminPauseJobRoute,
  adminResumeJobRoute,
  adminQueueConcurrencyRoute,
  adminQueuePauseRoute,
  adminQueueResumeRoute,
  adminQueueRunNowRoute,
  adminJobSchedulesRoute,
  adminAddJobTriggerRoute,
  adminRemoveJobTriggerRoute,
  adminJobHistoryRoute,
  adminJobHistoryIssuesRoute,
  adminMonitorHistoryRoute,
} from '@ValenceServer/routes/AdminRoute';
import { RESET_LIBRARY_JOB } from '@ValenceServer/jobs/jobDefinitions';
import {
  SCAN_LIBRARY_JOB,
  REGENERATE_PREVIEWS_JOB,
  REGENERATE_TRICKPLAY_JOB,
  FETCH_LOGOS_JOB,
  CLEAR_LIBRARY_PARTS_JOB,
  DETECT_SEGMENTS_JOB,
  READ_CERTIFICATES_AGAIN_JOB,
} from '@ValenceServer/jobs/JobQueue';
import { listeningFor } from '@ValenceServer/music/listeningFor';
import { registerEmailRoutes } from '@ValenceServer/email/registerEmailRoutes';
import { registerTelemetryRoutes } from '@ValenceServer/telemetry/registerTelemetryRoutes';
import type { AppContext } from '@ValenceServer/api/AppContext';
import type { OpenAPIHono } from '@hono/zod-openapi';
import { refuse } from '@ValenceI18n/refuse';
import { readOrigin } from '@ValenceCore/network/readOrigin';
import { LogQuerySchema } from '@ValenceContracts/schemas/Log';
import { PLAYBACK_STOPPED_IN_THE_LOG } from '@ValenceContracts/constants/PLAYBACK_STOPPED_IN_THE_LOG';
import { orderDevices } from '@ValenceContracts/functions/orderDevices';

const DAY_MS = 86_400_000;

/**
 * Registers the admin endpoints.
 *
 * @param app - The application to register them on.
 * @param context - What they are answered with.
 */
const serveAdmin = (app: OpenAPIHono, context: AppContext): void => {
  const {
    settings,
    SERVER_VERSION,
    permissions,
    library,
    playback,
    maintenance,
    schedules,
    presence,
    splashscreen,
    music,
    books,
    bookDevices,
    videoDevices,
    listUsers,
    capabilities,
    hardware,
    testHardware,
    transcodeDevices,
    placeDevices,
    folderReach,
    artworkUsage,
    bookPageUsage,
    libraryBytes,
    measureStorage,
    stalledJobs,
    isTranscoderReachable,
    transcoderAddress,
    jobDefinitions,
    cancelJob,
    jobPausing,
    controlQueue,
    searchCatalogue,
    logs,
    jobHistory,
    resourceHistory,
    within,
    requires,
    email,
    telemetry,
    subtitleFinder,
    history,
    recordAudit,
    peerRequests,
    configuredOrigins,
  } = context;

  registerEmailRoutes(app, { email, requires, recordAudit });
  registerTelemetryRoutes(app, { telemetry, requires, recordAudit });
  registerSubtitleFindingRoutes(app, {
    finder: subtitleFinder,
    requires,
    recordAudit,
    isFromALinkedServer: (headers) => peerRequests.has(headers),
  });

  app.openapi(searchCatalogueRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'media.override'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const { query, kind } = context.req.valid('query');
    const { found, refusal } = await findSayingWhy(() => searchCatalogue(query, kind));

    return refusal === null ? context.json({ matches: found }, 200) : context.json(refusal, 503);
  });

  app.openapi(adminLogsRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'server.monitor'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    if (logs === undefined) {
      return context.json({ records: [], total: 0 }, 200);
    }

    return context.json(await logs.read(context.req.valid('json')), 200);
  });

  app.openapi(adminLogHistogramRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'server.monitor'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const query = context.req.valid('json');

    if (logs === undefined) {
      const untilMs = query.untilMs ?? Date.now();

      return context.json(
        { fromMs: query.sinceMs ?? untilMs - 3_600_000, untilMs, bucketMs: 60_000, buckets: [] },
        200,
      );
    }

    return context.json(await logs.histogram(query, Date.now()), 200);
  });

  app.openapi(adminLogFacetsRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'server.monitor'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    if (logs === undefined) {
      return context.json({ sources: [], jobKinds: [] }, 200);
    }

    return context.json(await logs.facets(context.req.valid('json')), 200);
  });

  app.openapi(adminTestHardwareRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'server.settings'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const asked = context.req.valid('json').accel ?? (await settings.read()).hardwareAccel;
    const report = await (testHardware?.(asked) ?? Promise.resolve(null)).catch(() => null);

    if (report === null) {
      return context.json(refuse('error.admin.theMediaServiceCouldNotBe'), 503);
    }

    return context.json(report, 200);
  });

  app.openapi(adminTranscodeDevicesRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'server.monitor'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const [found, current] = await Promise.all([
      within(transcodeDevices?.().catch(() => []) ?? Promise.resolve([]), []),
      settings.read(),
    ]);

    return context.json({ devices: orderDevices(found, current.hardwareDevices) }, 200);
  });

  app.openapi(adminMeasureStorageRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'server.monitor'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const measured = await measureStorage?.();

    return context.json(
      {
        cache: measured?.cache ?? null,
        artwork: measured?.artwork ?? null,
        bookPages: measured?.bookPages ?? null,
        libraryBytes: measured?.libraryBytes ?? 0,
      },
      200,
    );
  });

  app.openapi(adminOverviewRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'server.monitor'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const listed = library.list(asTheServer);
    const [
      users,
      current,
      libraries,
      transcoderCapabilities,
      isReachable,
      machine,
      stopped,
      reached,
    ] = await Promise.all([
      listUsers?.() ?? Promise.resolve([]),
      settings.read(),
      listed,
      within(capabilities?.().catch(() => null) ?? Promise.resolve(null), null),
      within(isTranscoderReachable(), false),
      within(hardware?.().catch(() => null) ?? Promise.resolve(null), null),
      within(
        logs
          ?.read(
            LogQuerySchema.parse({
              levels: ['warn'],
              sources: ['playback'],
              search: PLAYBACK_STOPPED_IN_THE_LOG,
              sinceMs: Date.now() - DAY_MS,
              limit: 1,
            }),
          )
          .then((found) => found.total)
          .catch(() => 0) ?? Promise.resolve(0),
        0,
      ),
      within(
        listed
          .then(
            (own) =>
              folderReach?.(
                own
                  .filter((entry) => readLinkedAddress(entry.path) === null)
                  .map((entry) => entry.path),
              ) ?? null,
          )
          .catch(() => null),
        null,
      ),
    ]);

    const unreadableLibraries = libraries
      .filter((entry) =>
        reached?.some((folder) => folder.folder === entry.path && !folder.isReadable),
      )
      .map((entry) => ({ name: entry.name, path: entry.path }));

    return context.json(
      {
        users,
        settings: {
          hasCatalogueKey: current.catalogueApiKey !== '',
          hasAudioDbKey: current.audioDbKey !== '',
          hasOmdbKey: current.omdbKey !== '',
          hasFanartKey: current.fanartKey !== '',
          hasKlipyKey: current.klipyKey !== '',
          hasLastFmKey: current.lastFmKey !== '',
          musicBrainz: current.musicBrainz,
          musicBrainzIsReachable:
            current.musicBrainz.address === ''
              ? null
              : musicBrainzReachability.of(current.musicBrainz.address),
          hasYouTubeKey: current.youTubeKey !== '',
          hasHardcoverKey: current.hardcoverKey !== '',
          hardwareAccel: current.hardwareAccel,
          spreadAcrossDevices: current.spreadAcrossDevices,
          hardwareDevices: current.hardwareDevices,
          whenDevicesFull: current.whenDevicesFull,
          previewQuality: current.previewQuality,
          usesKeyframeThumbnails: current.usesKeyframeThumbnails,
          certificationRegion: current.certificationRegion,
          showsProfilesBeforeSignIn: current.showsProfilesBeforeSignIn,
          allowedApps: current.allowedApps,
          fetchesCatalogueTrailers: current.fetchesCatalogueTrailers,
          playsCatalogueTrailers: current.playsCatalogueTrailers,
          showsCalendar: current.showsCalendar,
          usesShortSegments: current.usesShortSegments,
          playsEpisodesGapless: current.playsEpisodesGapless,
          fetchesMusicDetails: current.fetchesMusicDetails,
          requestReleaseTypes: current.requestReleaseTypes,
          controlsConnectedApps: current.controlsConnectedApps,
          findsFaces: current.findsFaces,
          findsSongs: current.findsSongs,
          roundness: current.roundness,
          language: current.language,
          hiddenAlerts: current.hiddenAlerts,
          keepsDownloadsForDays: current.keepsDownloadsForDays,
          splashscreen: await splashscreen.address(),
          wayInMessage: current.wayInMessage,
          telemetryEnabled: current.telemetryEnabled,
          usesPushRelay: current.usesPushRelay,
          isTelemetryOffByEnvironment: telemetry.isHeldOffByEnvironment,
          trustedOrigins: current.trustedOrigins,
          configuredOrigins: [...configuredOrigins],
          cookieSecure: current.cookieSecure,
        },
        transcoder: {
          isReachable,
          address: transcoderAddress,
          ffmpegVersion: transcoderCapabilities?.ffmpegVersion ?? null,
          ffmpegSupported: transcoderCapabilities?.ffmpegSupported ?? true,
          hardwareAccels: transcoderCapabilities?.hardwareAccels ?? [],
          chains: transcoderCapabilities?.chains ?? [],
          concurrentRenders: transcoderCapabilities?.concurrentRenders ?? 0,
          toneMapping: transcoderCapabilities?.toneMapping ?? 'unavailable',
          hardwareToneMaps: transcoderCapabilities?.hardwareToneMaps ?? [],
          unreadableLibraries,
        },
        hardware: machine,
        library: {
          libraryCount: libraries.length,
          itemCount: libraries.reduce((total, entry) => total + entry.itemCount, 0),
          bytes: await (libraryBytes?.() ?? Promise.resolve(0)),
        },
        artwork: artworkUsage?.() ?? null,
        bookPages: bookPageUsage?.() ?? null,
        jobs: { stalled: stalledJobs?.() ?? [] },
        playback: { stoppedLastDay: stopped },
      },
      200,
    );
  });

  app.openapi(adminSettingsRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'server.settings'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const patch = context.req.valid('json');
    const origins = patch.trustedOrigins?.map(readOrigin);

    if (origins?.includes(null) === true) {
      return context.json(refuse('error.admin.everyAddressMustBeAWebAddress'), 400);
    }

    const before = await settings.read();
    const asked = patch.musicBrainz?.address ?? '';
    const answered =
      asked === '' || asked === before.musicBrainz.address
        ? 'answers'
        : await checkMusicBrainzServer(asked, valenceUserAgent(SERVER_VERSION, true));

    if (answered !== 'answers') {
      return context.json(
        refuse(
          answered === 'searchless'
            ? 'error.admin.thatMusicBrainzServerCannotSearch'
            : 'error.admin.thatMusicBrainzServerCannotBeReached',
        ),
        400,
      );
    }

    const updated = await settings.write({
      ...(patch.musicBrainz === undefined ? {} : { musicBrainz: patch.musicBrainz }),
      ...(patch.catalogueApiKey === undefined ? {} : { catalogueApiKey: patch.catalogueApiKey }),
      ...(patch.audioDbKey === undefined ? {} : { audioDbKey: patch.audioDbKey }),
      ...(patch.omdbKey === undefined ? {} : { omdbKey: patch.omdbKey }),
      ...(patch.fanartKey === undefined ? {} : { fanartKey: patch.fanartKey }),
      ...(patch.klipyKey === undefined ? {} : { klipyKey: patch.klipyKey }),
      ...(patch.lastFmKey === undefined ? {} : { lastFmKey: patch.lastFmKey }),
      ...(patch.youTubeKey === undefined ? {} : { youTubeKey: patch.youTubeKey }),
      ...(patch.hardcoverKey === undefined ? {} : { hardcoverKey: patch.hardcoverKey }),
      ...(patch.hardwareAccel === undefined ? {} : { hardwareAccel: patch.hardwareAccel }),
      ...(patch.spreadAcrossDevices === undefined
        ? {}
        : { spreadAcrossDevices: patch.spreadAcrossDevices }),
      ...(patch.hardwareDevices === undefined ? {} : { hardwareDevices: patch.hardwareDevices }),
      ...(patch.whenDevicesFull === undefined ? {} : { whenDevicesFull: patch.whenDevicesFull }),
      ...(patch.previewQuality === undefined ? {} : { previewQuality: patch.previewQuality }),
      ...(patch.usesKeyframeThumbnails === undefined
        ? {}
        : { usesKeyframeThumbnails: patch.usesKeyframeThumbnails }),
      ...(patch.certificationRegion === undefined
        ? {}
        : { certificationRegion: patch.certificationRegion.toUpperCase() }),
      ...(patch.allowedApps === undefined ? {} : { allowedApps: patch.allowedApps }),
      ...(patch.showsProfilesBeforeSignIn === undefined
        ? {}
        : { showsProfilesBeforeSignIn: patch.showsProfilesBeforeSignIn }),
      ...(patch.fetchesCatalogueTrailers === undefined
        ? {}
        : { fetchesCatalogueTrailers: patch.fetchesCatalogueTrailers }),
      ...(patch.playsCatalogueTrailers === undefined
        ? {}
        : { playsCatalogueTrailers: patch.playsCatalogueTrailers }),
      ...(patch.showsCalendar === undefined ? {} : { showsCalendar: patch.showsCalendar }),
      ...(patch.usesShortSegments === undefined
        ? {}
        : { usesShortSegments: patch.usesShortSegments }),
      ...(patch.playsEpisodesGapless === undefined
        ? {}
        : { playsEpisodesGapless: patch.playsEpisodesGapless }),
      ...(patch.fetchesMusicDetails === undefined
        ? {}
        : { fetchesMusicDetails: patch.fetchesMusicDetails }),
      ...(patch.requestReleaseTypes === undefined
        ? {}
        : { requestReleaseTypes: patch.requestReleaseTypes }),
      ...(patch.controlsConnectedApps === undefined
        ? {}
        : { controlsConnectedApps: patch.controlsConnectedApps }),
      ...(patch.findsFaces === undefined ? {} : { findsFaces: patch.findsFaces }),
      ...(patch.findsSongs === undefined ? {} : { findsSongs: patch.findsSongs }),
      ...(patch.roundness === undefined ? {} : { roundness: patch.roundness }),
      ...(patch.language === undefined ? {} : { language: patch.language }),
      ...(patch.hiddenAlerts === undefined
        ? {}
        : { hiddenAlerts: [...new Set(patch.hiddenAlerts)] }),
      ...(patch.keepsDownloadsForDays === undefined
        ? {}
        : { keepsDownloadsForDays: patch.keepsDownloadsForDays }),
      ...(patch.wayInMessage === undefined ? {} : { wayInMessage: patch.wayInMessage }),
      ...(patch.telemetryEnabled === undefined ? {} : { telemetryEnabled: patch.telemetryEnabled }),
      ...(patch.usesPushRelay === undefined ? {} : { usesPushRelay: patch.usesPushRelay }),
      ...(origins === undefined
        ? {}
        : {
            trustedOrigins: [
              ...new Set(origins.filter((origin): origin is string => origin !== null)),
            ],
          }),
    });

    await recordAudit(
      context,
      'settings.changed',
      null,
      { settings: Object.keys(patch).join(', ') },
      { foldWithinMs: SETTINGS_FOLD_WITHIN_MS },
    );

    if (
      patch.spreadAcrossDevices !== undefined ||
      patch.hardwareDevices !== undefined ||
      patch.whenDevicesFull !== undefined
    ) {
      void placeDevices?.();
    }

    if (updated.certificationRegion !== before.certificationRegion) {
      await maintenance.run(READ_CERTIFICATES_AGAIN_JOB);
    }

    if (updated.previewQuality !== before.previewQuality) {
      const libraries = await library.list(asTheServer);

      await Promise.all(
        libraries
          .filter((entry) => !isBookKind(entry.kind))
          .map((entry) => library.remakePreviews(entry.id)),
      );
    }

    return context.json(
      {
        hasCatalogueKey: updated.catalogueApiKey !== '',
        hasAudioDbKey: updated.audioDbKey !== '',
        hasOmdbKey: updated.omdbKey !== '',
        hasFanartKey: updated.fanartKey !== '',
        hasKlipyKey: updated.klipyKey !== '',
        hasLastFmKey: updated.lastFmKey !== '',
        musicBrainz: updated.musicBrainz,
        hasYouTubeKey: updated.youTubeKey !== '',
        hasHardcoverKey: updated.hardcoverKey !== '',
        trustedOrigins: updated.trustedOrigins,
        configuredOrigins: [...configuredOrigins],
        cookieSecure: updated.cookieSecure,
        hardwareAccel: updated.hardwareAccel,
        spreadAcrossDevices: updated.spreadAcrossDevices,
        hardwareDevices: updated.hardwareDevices,
        whenDevicesFull: updated.whenDevicesFull,
        previewQuality: updated.previewQuality,
        usesKeyframeThumbnails: updated.usesKeyframeThumbnails,
        certificationRegion: updated.certificationRegion,
        showsProfilesBeforeSignIn: updated.showsProfilesBeforeSignIn,
        allowedApps: updated.allowedApps,
        fetchesCatalogueTrailers: updated.fetchesCatalogueTrailers,
        playsCatalogueTrailers: updated.playsCatalogueTrailers,
        showsCalendar: updated.showsCalendar,
        usesShortSegments: updated.usesShortSegments,
        playsEpisodesGapless: updated.playsEpisodesGapless,
        fetchesMusicDetails: updated.fetchesMusicDetails,
        requestReleaseTypes: updated.requestReleaseTypes,
        controlsConnectedApps: updated.controlsConnectedApps,
        findsFaces: updated.findsFaces,
        findsSongs: updated.findsSongs,
        roundness: updated.roundness,
        language: updated.language,
        hiddenAlerts: updated.hiddenAlerts,
        keepsDownloadsForDays: updated.keepsDownloadsForDays,
        splashscreen: await splashscreen.address(),
        wayInMessage: updated.wayInMessage,
        telemetryEnabled: updated.telemetryEnabled,
        usesPushRelay: updated.usesPushRelay,
        isTelemetryOffByEnvironment: telemetry.isHeldOffByEnvironment,
      },
      200,
    );
  });

  app.openapi(adminWatchHistoryRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'streaming.view'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const { limit } = context.req.valid('query');

    return context.json(
      { viewings: (await history?.recent(limit === undefined ? {} : { limit })) ?? [] },
      200,
    );
  });

  app.openapi(adminSessionsRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'streaming.view'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const listeningOn = async (clientId: string) => {
      const nowPlaying = music?.devices.playingOn(clientId) ?? null;

      if (music === undefined || nowPlaying === null) {
        return null;
      }

      return listeningFor(
        nowPlaying,
        await music.library.readTrackFile(asTheServer, nowPlaying.trackId),
      );
    };

    const bookOnShow = async (bookId: string) => {
      const found = (await books?.read(bookId)) ?? null;

      return found === null
        ? null
        : {
            bookId,
            title: found.book.title,
            authors: found.book.authors ?? [],
            hasCover: found.book.hasCover,
          };
    };

    const bookListeningOn = async (clientId: string) => {
      const nowListening = bookDevices?.listeningOn(clientId) ?? null;
      const shown = nowListening === null ? null : await bookOnShow(nowListening.bookId);

      return nowListening === null || shown === null
        ? null
        : {
            ...shown,
            isPlaying: nowListening.isPlaying,
            positionSeconds: nowListening.positionSeconds,
            durationSeconds: nowListening.durationSeconds,
            reportedAtMs: nowListening.reportedAtMs,
          };
    };

    const readingOn = async (clientId: string) => {
      const nowReading = bookDevices?.readingOn(clientId) ?? null;
      const shown = nowReading === null ? null : await bookOnShow(nowReading.bookId);

      return nowReading === null || shown === null
        ? null
        : {
            ...shown,
            fraction: nowReading.fraction,
            pageNumber: nowReading.pageNumber,
            reportedAtMs: nowReading.reportedAtMs,
          };
    };

    const everyone = presence.list();
    const shown = everyone.filter(isShownAsASession);
    const limits = new Map<string, Promise<StreamLimit>>();
    const limitOf = (accountId: string): Promise<StreamLimit> => {
      const known = limits.get(accountId);

      if (known !== undefined) {
        return known;
      }

      const reading = (async () =>
        readStreamLimit(
          (await settings.read()).streamLimits,
          accountId,
          await permissions.rolesFor(accountId),
        ))();

      limits.set(accountId, reading);

      return reading;
    };

    return context.json(
      await Promise.all(
        shown.map(async (entry) => ({
          clientId: entry.clientId,
          accountId: entry.accountId,
          profileId: entry.profileId,
          profileName: entry.profileName,
          isGuest: entry.viaShare !== null,
          guestOf: entry.guestOf,
          fromServer: entry.fromServer,
          deviceLabel: entry.deviceLabel,
          device:
            entry.identity === null
              ? verbatimMessage(entry.deviceLabel)
              : nameTheDevice(entry.identity, entry.renamed),
          client: entry.identity === null ? null : nameTheClient(entry.identity),
          identity: entry.identity,
          userAgent: entry.userAgent,
          clientKind: entry.clientKind ?? 'browser',
          connectedAt: entry.connectedAt,
          playback:
            entry.playback === null
              ? null
              : {
                  ...entry.playback,
                  health:
                    entry.playback.health === null
                      ? null
                      : {
                          ...entry.playback.health,
                          ageMs: presence.healthAgeOf(entry.clientId),
                        },
                },
          listening: await listeningOn(entry.clientId),
          bookListening: await bookListeningOn(entry.clientId),
          reading: await readingOn(entry.clientId),
          controlledFrom:
            videoDevices?.controllerOf(entry.clientId) ??
            music?.devices.controllerOf(entry.clientId) ??
            null,
          remoteFor:
            videoDevices?.remoteFor(entry.clientId) ??
            music?.devices.remoteFor(entry.clientId) ??
            null,
          streams:
            entry.accountId === null
              ? null
              : {
                  limit: await limitOf(entry.accountId),
                  now: streamsOf(everyone, entry.accountId),
                },
        })),
      ),
      200,
    );
  });

  app.openapi(adminStopSessionRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'streaming.control'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const { clientId } = context.req.valid('param');
    const stopping = presence.list().find((entry) => entry.clientId === clientId);
    const auditStop = () =>
      recordAudit(
        context,
        'stream.stopped',
        stopping?.playback?.seriesTitle ?? stopping?.playback?.mediaTitle ?? null,
        {
          ...(stopping?.profileName === null || stopping?.profileName === undefined
            ? {}
            : { watcher: stopping.profileName }),
          ...(stopping?.deviceLabel === undefined ? {} : { device: stopping.deviceLabel }),
        },
      );

    if (
      await stopPlayingOn(
        { playback, music, bookDevices },
        clientId,
        stopping?.playback?.transcoderSessionId ?? null,
      )
    ) {
      await auditStop();

      return context.body(null, 204);
    }

    if (!presence.stop(clientId, t('server.admin.thisStreamWasStoppedByAn'))) {
      return context.json(refuse('error.admin.thatTabIsNotOpen'), 404);
    }

    await auditStop();

    return context.body(null, 204);
  });

  app.openapi(adminPauseSessionRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'streaming.control'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const { clientId } = context.req.valid('param');
    const entry = presence.list().find((candidate) => candidate.clientId === clientId);

    if (entry === undefined) {
      return context.json(refuse('error.admin.thatTabIsNotOpen'), 404);
    }

    if (
      !presence.pause(clientId, t('server.admin.thisStreamWasPausedByAn')) &&
      music?.devices.order(clientId, { kind: 'pause' }) !== true &&
      bookDevices?.order(clientId, 'pause') !== true
    ) {
      return context.json(refuse('error.admin.thatTabIsNotWatchingAnything'), 409);
    }

    return context.body(null, 204);
  });

  app.openapi(adminMessageSessionRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'streaming.control'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const { clientId } = context.req.valid('param');

    if (!presence.message(clientId, context.req.valid('json').text)) {
      return context.json(refuse('error.admin.thatTabIsNotOpen'), 404);
    }

    return context.body(null, 204);
  });

  app.openapi(adminResumeSessionRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'streaming.control'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const { clientId } = context.req.valid('param');
    const isListening = music?.devices.order(clientId, { kind: 'resume' }) === true;
    const isListeningToABook = bookDevices?.order(clientId, 'resume') === true;

    if (!presence.resume(clientId) && !isListening && !isListeningToABook) {
      return context.json(refuse('error.admin.thatTabIsNotOpen'), 404);
    }

    return context.body(null, 204);
  });

  app.openapi(adminJobDefinitionsRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'jobs.run'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    return context.json({ definitions: [...jobDefinitions] }, 200);
  });

  app.openapi(adminRunJobRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'jobs.run'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const { kind } = context.req.valid('param');
    const { libraryId, force, parts } = context.req.valid('json');

    const definition = jobDefinitions.find((job) => job.kind === kind);

    if (definition?.runsByHand === false) {
      return context.json(refuse('error.admin.thatJobStartsItselfWhenThere'), 409);
    }

    if (
      definition?.destructive === true &&
      !(await requires(context.req.raw.headers, 'jobs.runDestructive'))
    ) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    if (definition !== undefined && !definition.needsLibrary) {
      const asked = await maintenance.run(kind);

      if (asked.jobId === null) {
        return context.json(refuse('error.admin.nothingIsRunningThatUnderAny'), 404);
      }

      await recordAudit(context, 'job.started', null, { job: kind });

      return context.json({ jobId: asked.jobId, state: asked.state }, 202);
    }

    if (libraryId === undefined) {
      return context.json(refuse('error.admin.thatJobNeedsALibrary'), 404);
    }

    if (definition?.takesParts === true && parts === undefined) {
      return context.json(refuse('error.admin.sayWhichPartsOfTheLibrary'), 400);
    }

    const libraryRunners: Record<string, () => Promise<{ jobId: string; state: string } | null>> = {
      [SCAN_LIBRARY_JOB]: () => library.scan(libraryId, force ?? false),
      [REGENERATE_PREVIEWS_JOB]: () => library.regeneratePreviews(libraryId),
      [REGENERATE_TRICKPLAY_JOB]: () => library.regenerateTrickplay(libraryId),
      [FETCH_LOGOS_JOB]: () => library.fetchLogos(libraryId),
      [DETECT_SEGMENTS_JOB]: () => library.detectSegments(libraryId),
      [RESET_LIBRARY_JOB]: () => library.reset(libraryId),
      [CLEAR_LIBRARY_PARTS_JOB]: () => library.clearParts(libraryId, parts ?? []),
    };

    const runner = libraryRunners[kind];

    if (runner === undefined) {
      return context.json(refuse('error.admin.noSuchJobKind'), 404);
    }

    const queued = await runner();

    if (queued === null) {
      return context.json(refuse('error.common.noSuchLibrary'), 404);
    }

    await recordAudit(
      context,
      'job.started',
      (await library.list(asTheServer)).find((entry) => entry.id === libraryId)?.name ?? null,
      { job: kind, ...(force === true ? { force: 'true' } : {}) },
    );

    return context.json(queued, 202);
  });

  app.openapi(adminCancelJobRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'jobs.run'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const { jobId } = context.req.valid('param');

    if (!(await cancelJob(jobId))) {
      return context.json(refuse('error.admin.nothingIsRunningUnderThatId'), 404);
    }

    const cancelled = await jobHistory?.readOne(jobId).catch(() => null);

    await recordAudit(
      context,
      'job.cancelled',
      null,
      cancelled === null || cancelled === undefined ? null : { job: cancelled.kind },
    );

    await controlQueue?.stopJob(jobId).catch(() => 0);

    return context.json({ jobId }, 202);
  });

  for (const [route, isPausing] of [
    [adminPauseJobRoute, true],
    [adminResumeJobRoute, false],
  ] as const) {
    app.openapi(route, async (context) => {
      if (!(await requires(context.req.raw.headers, 'jobs.run'))) {
        return context.json(refuse('common.thatIsForAdministrators'), 403);
      }

      const { jobId } = context.req.valid('param');
      const changed = isPausing ? jobPausing?.pause(jobId) : jobPausing?.resume(jobId);

      return changed === true
        ? context.json({ jobId, isPaused: isPausing }, 200)
        : context.json(refuse('error.admin.nothingIsRunningUnderThatId'), 404);
    });
  }

  app.openapi(adminQueueConcurrencyRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'jobs.run'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const { concurrency } = context.req.valid('json');

    try {
      await controlQueue?.setConcurrency(concurrency);
    } catch {
      return context.json(refuse('error.admin.theMediaServiceCouldNotBe'), 502);
    }

    return context.json({ concurrency }, 200);
  });

  app.openapi(adminQueuePauseRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'jobs.run'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    jobPausing?.pauseAll();

    try {
      await controlQueue?.pause();
    } catch {
      return context.json(refuse('error.admin.theMediaServiceCouldNotBe'), 502);
    }

    return context.json({ isPaused: true as const }, 200);
  });

  app.openapi(adminQueueResumeRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'jobs.run'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    jobPausing?.resumeAll();

    try {
      await controlQueue?.resume();
    } catch {
      return context.json(refuse('error.admin.theMediaServiceCouldNotBe'), 502);
    }

    return context.json({ isPaused: false as const }, 200);
  });

  app.openapi(adminQueueRunNowRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'jobs.run'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const { jobId } = context.req.valid('param');

    try {
      return (await controlQueue?.runNow(jobId)) === true
        ? context.json({ jobId }, 202)
        : context.json(refuse('error.admin.noSuchJobIsWaiting'), 404);
    } catch {
      return context.json(refuse('error.admin.theMediaServiceCouldNotBe'), 502);
    }
  });

  app.openapi(adminJobHistoryRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'jobs.run'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    if (jobHistory === undefined) {
      return context.json({ records: [], total: 0 }, 200);
    }

    const asked = context.req.valid('query');
    const read = await jobHistory.read({
      kind: asked.kind ?? null,
      status: asked.status ?? null,
      subject: asked.subject ?? null,
      search: asked.search ?? '',
      sinceMs: asked.sinceMs ?? null,
      untilMs: asked.untilMs ?? null,
      sort: asked.sort ?? 'newest',
      offset: asked.offset ?? 0,
      limit: asked.limit ?? 200,
      runningFirst: asked.runningFirst === 'true',
      hidesRoutine: asked.hidesRoutine === 'true',
      hasIssues: asked.hasIssues === undefined ? null : asked.hasIssues === 'true',
    });

    return context.json(
      {
        ...read,
        records: read.records.map((record) => ({
          ...record,
          isPaused: record.status === 'running' && (jobPausing?.isPaused(record.id) ?? false),
        })),
      },
      200,
    );
  });

  app.openapi(adminJobStatsRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'jobs.run'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const sinceMs = context.req.valid('query').sinceMs ?? Date.now() - 7 * 86_400_000;

    return context.json({ sinceMs, kinds: (await jobHistory?.readStats(sinceMs)) ?? [] }, 200);
  });

  app.openapi(adminJobRunRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'jobs.run'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const found = await jobHistory?.readOne(context.req.valid('param').jobRunId);

    return found === undefined || found === null
      ? context.json(refuse('error.admin.thatRunIsNotInThe'), 404)
      : context.json(found, 200);
  });

  app.openapi(adminJobHistoryIssuesRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'jobs.run'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    if (jobHistory === undefined) {
      return context.json([], 200);
    }

    const { jobRunId } = context.req.valid('param');

    return context.json(await jobHistory.readIssues(jobRunId), 200);
  });

  app.openapi(adminJobSchedulesRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'jobs.run'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    return context.json(
      { schedules: await schedules.list(), timezone: await schedules.timezone() },
      200,
    );
  });

  app.openapi(adminAddJobTriggerRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'jobs.run'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const { kind } = context.req.valid('param');
    const { trigger } = context.req.valid('json');
    const added = await schedules.add(kind, trigger);

    if (added === null) {
      return context.json(refuse('error.admin.noSuchJobKindOrOne'), 404);
    }

    return context.json(added, 201);
  });

  app.openapi(adminRemoveJobTriggerRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'jobs.run'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    const { kind, triggerId } = context.req.valid('param');

    if (!(await schedules.remove(kind, triggerId))) {
      return context.json(refuse('error.admin.noSuchTrigger'), 404);
    }

    return context.body(null, 204);
  });

  app.openapi(adminMonitorHistoryRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, 'server.monitor'))) {
      return context.json(refuse('common.thatIsForAdministrators'), 403);
    }

    if (resourceHistory === undefined) {
      return context.json({ records: [] }, 200);
    }

    const { range } = context.req.valid('query');

    return context.json({ records: await resourceHistory.read(range ?? '24h') }, 200);
  });
};

export { serveAdmin };
