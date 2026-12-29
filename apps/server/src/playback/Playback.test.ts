import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '@ValenceServer/App';
import { createMemoryAuth } from '@ValenceServer/auth/createMemoryAuth';
import { signUpForTest, signedInApp } from '@ValenceServer/auth/signUpForTest';
import { createMemoryPermissionService } from '@ValenceServer/auth/createMemoryPermissionService';
import { createMemoryLibraryService } from '@ValenceServer/library/createMemoryLibraryService';
import { createMemoryWatchProgressService } from '@ValenceServer/progress/createMemoryWatchProgressService';
import { createMemoryFavouriteService } from '@ValenceServer/favourites/createMemoryFavouriteService';
import { createMemoryRatingService } from '@ValenceServer/ratings/createMemoryRatingService';
import { createMemorySegmentService } from '@ValenceServer/segments/createMemorySegmentService';
import { createMemorySubtitleService } from '@ValenceServer/subtitles/createMemorySubtitleService';
import { createPresenceService } from '@ValenceServer/presence/PresenceService';
import type { MediaDetail } from '@ValenceContracts/schemas/Library';
import { createMemoryPlaybackService } from './createMemoryPlaybackService';
import { createPlaybackSessions } from './createPlaybackSessions';
import { createMemoryProfileService } from '@ValenceServer/profiles/createMemoryProfileService';
import { z } from 'zod';
import { PlaybackPlanSchema } from '@ValenceContracts/schemas/PlaybackPlan';
import type { MediaItem } from '@ValenceContracts/schemas/MediaItem';
import type { Logger } from '@ValenceServer/logging/Logger';
import type { PlaybackService } from './PlaybackService';
import type { QualityStepId } from '@ValenceContracts/schemas/QualityStep';

const ExplainSchema = z.object({ mode: z.string(), plan: PlaybackPlanSchema });

const StartSchema = z.object({
  sessionId: z.string(),
  delivery: z.union([
    z.object({ kind: z.literal('hls'), manifestUrl: z.string() }),
    z.object({ kind: z.literal('direct'), url: z.string() }),
  ]),
  mode: z.string(),
  plan: PlaybackPlanSchema,
  warnings: z.array(z.string()),
});

const BASE = 'http://localhost:8420';
const MEDIA_ID = '9c858901-8a57-4791-81fe-4c455b099bc9';
const MISSING_ID = '00000000-0000-4000-8000-000000000000';

const hdrMedia: MediaItem = {
  id: MEDIA_ID,
  title: 'Arrival',
  year: 2016,
  container: 'mkv',
  durationSeconds: 7200,
  videoCodec: 'hevc',
  videoRange: 'HDR10',
  videoBitDepth: 8,
  canCopySegments: true,
  videoIsInterlaced: false,
  width: 3840,
  height: 2160,
  bitrateKbps: 24000,
  audioStreams: [{ index: 1, codec: 'truehd', channels: 8, isDefault: true, isAtmos: true }],
  subtitleStreams: [],
};

const modestProfile = {
  schemaVersion: 1,
  name: 'Browser',
  maxWidth: 1920,
  maxHeight: 1080,
  maxBitrateKbps: 8000,
  maxAudioChannels: 2,
  supportedVideoRanges: ['SDR'],
  tenBitVideoCodecs: [],
  maxVideoLevels: {},
  canPlayInterlaced: true,
  canPlayAnamorphic: true,
  canRotate: true,
  unsupportedAudioProfiles: [],
  supportedSubtitleFormats: ['webvtt'],
  directPlayProfiles: [{ container: 'mp4', videoCodecs: ['h264'], audioCodecs: ['aac'] }],
  transcodingProfiles: [
    { container: 'ts', videoCodec: 'h264', audioCodec: 'aac', protocol: 'hls' },
  ],
};

const capableProfile = {
  ...modestProfile,
  name: 'Living room TV',
  maxWidth: 3840,
  maxHeight: 2160,
  maxBitrateKbps: 40000,
  maxAudioChannels: 8,
  supportedVideoRanges: ['SDR', 'HDR10'],
  tenBitVideoCodecs: [],
  maxVideoLevels: {},
  canPlayInterlaced: true,
  canPlayAnamorphic: true,
  canRotate: true,
  unsupportedAudioProfiles: [],
  directPlayProfiles: [
    { container: 'mkv', videoCodecs: ['hevc', 'h264'], audioCodecs: ['truehd', 'aac'] },
  ],
};

const MODEST_MEDIA_ID = '11111111-1111-4111-8111-111111111111';

const modestMedia: MediaItem = {
  id: MODEST_MEDIA_ID,
  title: 'A Modest Film',
  year: 2020,
  container: 'mkv',
  durationSeconds: 6000,
  videoCodec: 'h264',
  videoRange: 'SDR',
  videoBitDepth: 8,
  canCopySegments: true,
  videoIsInterlaced: false,
  width: 1920,
  height: 1080,
  bitrateKbps: 3000,
  audioStreams: [{ index: 1, codec: 'aac', channels: 2, isDefault: true, isAtmos: false }],
  subtitleStreams: [],
};

const ANIME_ID = '33333333-3333-4333-8333-333333333333';

const animeEpisode: MediaItem = {
  ...modestMedia,
  id: ANIME_ID,
  title: 'An Episode',
  audioStreams: [
    { index: 1, codec: 'aac', channels: 2, language: 'eng', isDefault: false, isAtmos: false },
    { index: 2, codec: 'aac', channels: 2, language: 'jpn', isDefault: true, isAtmos: false },
  ],
};

const build = (options: { unsupported?: boolean; log?: Logger } = {}) => {
  const { auth, settings, store } = createMemoryAuth();
  const playback = createMemoryPlaybackService({
    media: { [MEDIA_ID]: hdrMedia, [MODEST_MEDIA_ID]: modestMedia, [ANIME_ID]: animeEpisode },
    sessions: {},
    ...(options.unsupported === true ? { unsupported: true } : {}),
  });

  const permissions = createMemoryPermissionService();

  const app = createApp({
    auth,
    settings,
    permissions,
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    library: createMemoryLibraryService(),
    subtitles: createMemorySubtitleService(),
    segments: createMemorySegmentService(),
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
    playback,
    ...(options.log === undefined ? {} : { log: options.log }),
  });

  return { app: signedInApp(app, { auth, store, permissions, isAdministrator: true }), playback };
};

/**
 * A server two people can sign into, for the questions about whose viewing a session is.
 */
const shared = () => {
  const { auth, settings } = createMemoryAuth();
  const playback = createMemoryPlaybackService({
    media: { [MEDIA_ID]: hdrMedia, [MODEST_MEDIA_ID]: modestMedia },
    sessions: {},
  });

  const app = createApp({
    auth,
    settings,
    permissions: createMemoryPermissionService(),
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    library: createMemoryLibraryService(),
    subtitles: createMemorySubtitleService(),
    segments: createMemorySegmentService(),
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
    profiles: createMemoryProfileService(),
    playbackSessions: createPlaybackSessions(),
    playback,
  });

  return { app, auth, playback };
};

/**
 * Signs somebody up and answers with the cookie that keeps them signed in.
 */
const signedInAs = (
  app: ReturnType<typeof shared>['app'],
  auth: ReturnType<typeof shared>['auth'],
  email: string,
): Promise<string> =>
  signUpForTest(app, auth, { name: 'Somebody', email, password: 'a-long-enough-password' });

describe('whose viewing a session is', () => {
  it('does not serve one account the manifest of another account’s session', async () => {
    const { app, auth } = shared();
    const mine = await signedInAs(app, auth, 'mine@valence.local');
    const theirs = await signedInAs(app, auth, 'theirs@valence.local');

    const started = StartSchema.parse(
      await (
        await app.request(`${BASE}/api/playback/${MEDIA_ID}/session`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', cookie: mine, origin: BASE },
          body: JSON.stringify({ deviceProfile: modestProfile }),
        })
      ).json(),
    );

    const response = await app.request(
      `${BASE}/api/playback/session/${encodeURIComponent(started.sessionId)}/index.m3u8`,
      { headers: { cookie: theirs, origin: BASE } },
    );

    expect(theirs).not.toBe(mine);
    expect(response.status).toBe(403);
  });

  it('serves it to the account that started it', async () => {
    const { app, auth } = shared();
    const mine = await signedInAs(app, auth, 'mine@valence.local');

    const started = StartSchema.parse(
      await (
        await app.request(`${BASE}/api/playback/${MEDIA_ID}/session`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', cookie: mine, origin: BASE },
          body: JSON.stringify({ deviceProfile: modestProfile }),
        })
      ).json(),
    );

    const response = await app.request(
      `${BASE}/api/playback/session/${encodeURIComponent(started.sessionId)}/index.m3u8`,
      { headers: { cookie: mine, origin: BASE } },
    );

    expect(response.status).toBe(200);
  });

  it('hands the account that started it an address a device being cast to can read with nothing else', async () => {
    const { app, auth } = shared();
    const mine = await signedInAs(app, auth, 'mine@valence.local');
    const theirs = await signedInAs(app, auth, 'theirs@valence.local');

    const started = StartSchema.parse(
      await (
        await app.request(`${BASE}/api/playback/${MEDIA_ID}/session`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', cookie: mine, origin: BASE },
          body: JSON.stringify({ deviceProfile: modestProfile }),
        })
      ).json(),
    );
    const castFor = (cookie: string) =>
      app.request(`${BASE}/api/playback/session/${encodeURIComponent(started.sessionId)}/cast`, {
        method: 'POST',
        headers: { cookie, origin: BASE },
      });

    expect((await castFor(theirs)).status).toBe(403);

    const { manifestUrl } = z
      .object({ manifestUrl: z.string() })
      .parse(await (await castFor(mine)).json());
    const read = await app.request(`${BASE}${manifestUrl}`);
    const forged = await app.request(`${BASE}/api/playback/cast/${'a'.repeat(43)}/index.m3u8`);

    expect(read.status).toBe(200);
    expect(await read.text()).toContain('#EXTM3U');
    expect(forged.status).toBe(404);
  });

  it('serves a session nobody is holding, which is one started before anybody was recorded', async () => {
    const { app, auth, playback } = shared();
    const mine = await signedInAs(app, auth, 'mine@valence.local');

    playback.state.sessions['session-nobody-claimed'] = {
      'index.m3u8': '#EXTM3U\n#EXT-X-VERSION:7\n',
    };

    const response = await app.request(
      `${BASE}/api/playback/session/session-nobody-claimed/index.m3u8`,
      { headers: { cookie: mine, origin: BASE } },
    );

    expect(response.status).toBe(200);
  });
});

const post = (path: string, body: object) =>
  new Request(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: BASE },
    body: JSON.stringify(body),
  });

/**
 * A logger that keeps each warning it is given, for the questions about what reaches the log.
 */
const aRecordingLog = () => {
  const warnings: { source: string; message: string; aside: object | undefined }[] = [];
  const infos: { source: string; message: string; aside: object | undefined }[] = [];
  const log: Logger = {
    debug: () => {},
    info: (source, message, aside) => {
      infos.push({ source, message, aside });
    },
    warn: (source, message, aside) => {
      warnings.push({ source, message, aside });
    },
    error: () => {},
    about: () => log,
    flush: () => Promise.resolve(),
  };

  return { log, warnings, infos };
};

const aReport = {
  problem: 'damaged',
  mediaId: MEDIA_ID,
  sessionId: 'session-1',
  positionSeconds: 12,
  details: 'Error 101: This file is damaged',
};

describe('reporting what stopped playing', () => {
  it('writes the report to the playback log, for the admin', async () => {
    const { log, warnings } = aRecordingLog();
    const { app } = build({ log });

    const response = await app.request(post('/api/playback/problems?clientId=tab-1', aReport));

    expect(response.status).toBe(204);
    expect(warnings).toStrictEqual([
      {
        source: 'playback',
        message: 'Playback stopped: error 101 (damaged)',
        aside: {
          detail: 'Error 101: This file is damaged',
          context: { mediaId: MEDIA_ID, sessionId: 'session-1' },
        },
      },
    ]);
  });

  it('refuses a problem it has never heard of', async () => {
    const { app } = build();

    const response = await app.request(
      post('/api/playback/problems?clientId=tab-1', { ...aReport, problem: 'gremlins' }),
    );

    expect(response.status).toBe(400);
  });

  it('stops listening to a device that reports over and over', async () => {
    const { log, warnings } = aRecordingLog();
    const { app } = build({ log });

    const answers = [];

    for (let report = 0; report < 21; report += 1) {
      answers.push(
        (await app.request(post('/api/playback/problems?clientId=tab-1', aReport))).status,
      );
    }

    expect(answers.at(-1)).toBe(429);
    expect(warnings).toHaveLength(20);
  });

  it('counts reports by who sends them, not by the device they name', async () => {
    const { log, warnings } = aRecordingLog();
    const { app } = build({ log });

    const answers = [];

    for (let report = 0; report < 21; report += 1) {
      answers.push(
        (
          await app.request(
            post(`/api/playback/problems?clientId=tab-${report.toString()}`, aReport),
          )
        ).status,
      );
    }

    expect(answers.at(-1)).toBe(429);
    expect(warnings).toHaveLength(20);
  });

  it('refuses a report sent for somebody else’s device', async () => {
    const presence = createPresenceService();
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();
    const { log, warnings } = aRecordingLog();

    const app = signedInApp(
      createApp({
        auth,
        settings,
        permissions,
        countUsers: () => Promise.resolve(1),
        promoteToAdmin: () => Promise.resolve(null),
        library: createMemoryLibraryService(),
        subtitles: createMemorySubtitleService(),
        segments: createMemorySegmentService(),
        progress: createMemoryWatchProgressService(),
        favourites: createMemoryFavouriteService(),
        ratings: createMemoryRatingService(),
        playback: createMemoryPlaybackService({ media: {}, sessions: {} }),
        presence,
        log,
      }),
      { auth, store, permissions, isAdministrator: true },
    );

    presence.connect({
      clientId: 'tab-2',
      socketId: 'socket-2',
      accountId: 'somebody-else',
      profileId: null,
      profileName: null,
      deviceLabel: 'Chrome on macOS',
      send: () => {},
    });

    const response = await app.request(post('/api/playback/problems?clientId=tab-2', aReport));

    expect(response.status).toBe(403);
    expect(warnings).toHaveLength(0);
  });
});

describe('noting what a player put right by itself', () => {
  it('writes a recovery to the playback log, against the session', async () => {
    const { log, infos } = aRecordingLog();
    const { app } = build({ log });

    const response = await app.request(
      post('/api/playback/notes?clientId=tab-1', {
        kind: 'recovered',
        mediaId: MEDIA_ID,
        sessionId: 'session-1',
        atSeconds: 1669,
      }),
    );

    expect(response.status).toBe(204);
    expect(infos).toHaveLength(1);
    expect(infos[0]?.source).toBe('playback');
    expect(infos[0]?.message).toMatch(/^Playback recovered by itself at 27:49 for /u);
    expect(infos[0]?.aside).toStrictEqual({
      context: { mediaId: MEDIA_ID, sessionId: 'session-1' },
    });
  });

  it('writes a watch party moving somebody to the playback log', async () => {
    const { log, infos } = aRecordingLog();
    const { app } = build({ log });

    await app.request(
      post('/api/playback/notes?clientId=tab-1', {
        kind: 'caughtUp',
        partyId: 'p-1',
        fromSeconds: 0,
        toSeconds: 1424,
        because: 'drifted',
      }),
    );

    expect(infos).toHaveLength(1);
    expect(infos[0]?.message).toMatch(
      /^Watch party p-1 moved .+ from 0:00 to 23:44, after drifting$/u,
    );
  });

  it('stops listening to a device that notes over and over', async () => {
    const { log, infos } = aRecordingLog();
    const { app } = build({ log });
    const answers = [];

    for (let note = 0; note < 61; note += 1) {
      answers.push(
        (
          await app.request(
            post('/api/playback/notes?clientId=tab-1', {
              kind: 'recovered',
              mediaId: MEDIA_ID,
              sessionId: null,
              atSeconds: note,
            }),
          )
        ).status,
      );
    }

    expect(answers.at(-1)).toBe(429);
    expect(infos).toHaveLength(60);
  });
});

describe('playback explain', () => {
  it('explains a real library item', async () => {
    const { app } = build();

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/explain`, { deviceProfile: modestProfile }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ mode: 'Transcode' });
  });

  it('explains why, on every axis', async () => {
    const { app } = build();

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/explain`, { deviceProfile: modestProfile }),
    );
    const body = ExplainSchema.parse(await response.json());

    expect(body.plan.video.reason.code).toBe('VideoCodecNotSupported');
    expect(body.plan.audio.reason.code).toBe('AudioCodecNotSupported');
    expect(body.plan.container.reason.detail).toBeTruthy();
  });

  it('reports direct play for a capable client', async () => {
    const { app } = build();

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/explain`, { deviceProfile: capableProfile }),
    );

    expect(await response.json()).toMatchObject({ mode: 'DirectPlay' });
  });

  it('offers what to convert to a session, and not to an explanation, which never converts', async () => {
    const { app } = build();
    const body = await (await app.request(`${BASE}/api/openapi.json`)).json();

    expect(body).toHaveProperty([
      'components',
      'schemas',
      'PlaybackStartRequest',
      'properties',
      'converted',
    ]);
    expect(body).not.toHaveProperty([
      'components',
      'schemas',
      'PlaybackExplainRequest',
      'properties',
      'converted',
    ]);
    expect(body).toHaveProperty([
      'components',
      'schemas',
      'PlaybackExplainRequest',
      'properties',
      'deviceProfile',
    ]);
  });

  it('starts nothing when only explaining', async () => {
    const { app, playback } = build();

    await app.request(post(`/api/playback/${MEDIA_ID}/explain`, { deviceProfile: modestProfile }));

    expect(Object.keys(playback.state.sessions)).toHaveLength(0);
  });

  it('reports an unknown item', async () => {
    const { app } = build();

    const response = await app.request(
      post(`/api/playback/${MISSING_ID}/explain`, { deviceProfile: modestProfile }),
    );

    expect(response.status).toBe(404);
  });

  it('rejects an invalid device profile', async () => {
    const { app } = build();

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/explain`, {
        deviceProfile: { ...modestProfile, directPlayProfiles: [] },
      }),
    );

    expect(response.status).toBe(400);
  });
});

describe('playback sessions', () => {
  it('starts a session and returns a manifest url', async () => {
    const { app } = build();

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/session`, { deviceProfile: modestProfile }),
    );
    const body = StartSchema.parse(await response.json());

    expect(response.status).toBe(200);
    expect(body.delivery.kind).toBe('hls');
    expect(body.delivery.kind === 'hls' && body.delivery.manifestUrl).toContain(
      '/api/playback/session/',
    );
  });

  it('writes where a session started, how and why to the playback log', async () => {
    const { log, infos } = aRecordingLog();
    const { app } = build({ log });

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/session`, {
        deviceProfile: modestProfile,
        startSeconds: 1669,
        startedBecause: 'recovering',
      }),
    );
    const body = StartSchema.parse(await response.json());

    expect(infos).toHaveLength(1);
    expect(infos[0]?.source).toBe('playback');
    expect(infos[0]?.message).toMatch(
      /^Playback started at 27:49 \(Transcode\) for .+: recovering from a failure$/u,
    );
    expect(infos[0]?.aside).toStrictEqual({
      context: { mediaId: MEDIA_ID, sessionId: body.sessionId },
    });
  });

  it('reports the mode and plan alongside the session', async () => {
    const { app } = build();

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/session`, { deviceProfile: modestProfile }),
    );
    const body = StartSchema.parse(await response.json());

    expect(body).toMatchObject({ mode: 'Transcode' });
    expect(body.plan.video.reason.code).toBe('VideoCodecNotSupported');
  });

  it('serves the manifest through the server rather than the media service', async () => {
    const { app } = build();

    const started = StartSchema.parse(
      await (
        await app.request(
          post(`/api/playback/${MEDIA_ID}/session`, { deviceProfile: modestProfile }),
        )
      ).json(),
    );

    const manifestUrl = started.delivery.kind === 'hls' ? started.delivery.manifestUrl : '';
    const manifest = await app.request(`${BASE}${manifestUrl}`);

    expect(manifest.status).toBe(200);
    expect(manifest.headers.get('content-type')).toContain('mpegurl');
    expect(await manifest.text()).toContain('#EXTM3U');
  });

  it('reports an unknown session file', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/playback/session/nope/index.m3u8`);

    expect(response.status).toBe(404);
  });

  it('reports an unknown item', async () => {
    const { app } = build();

    const response = await app.request(
      post(`/api/playback/${MISSING_ID}/session`, { deviceProfile: modestProfile }),
    );

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ problem: 'missing' });
  });

  it('reports when the server cannot produce a playable stream', async () => {
    const { app } = build({ unsupported: true });

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/session`, { deviceProfile: modestProfile }),
    );

    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ problem: 'unconvertible' });
  });

  it('stops a session', async () => {
    const { app, playback } = build();

    const started = StartSchema.parse(
      await (
        await app.request(
          post(`/api/playback/${MEDIA_ID}/session`, { deviceProfile: modestProfile }),
        )
      ).json(),
    );

    const response = await app.request(
      new Request(`${BASE}/api/playback/session/${started.sessionId}`, { method: 'DELETE' }),
    );

    expect(response.status).toBe(204);
    expect(Object.keys(playback.state.sessions)).toHaveLength(0);
  });

  it('reports stopping an unknown session', async () => {
    const { app } = build();

    const response = await app.request(
      new Request(`${BASE}/api/playback/session/nope`, { method: 'DELETE' }),
    );

    expect(response.status).toBe(404);
  });

  it('accepts a heartbeat for a running session', async () => {
    const { app } = build();

    const started = StartSchema.parse(
      await (
        await app.request(
          post(`/api/playback/${MEDIA_ID}/session`, { deviceProfile: modestProfile }),
        )
      ).json(),
    );

    const response = await app.request(
      post(`/api/playback/session/${started.sessionId}/heartbeat`, { isPlaying: false }),
    );

    expect(response.status).toBe(204);
  });

  it('reports a heartbeat for an unknown session', async () => {
    const { app } = build();

    const response = await app.request(
      post('/api/playback/session/nope/heartbeat', { isPlaying: true }),
    );

    expect(response.status).toBe(404);
  });

  it('accepts a seek position', async () => {
    const { app } = build();

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/session`, {
        deviceProfile: modestProfile,
        startSeconds: 120,
      }),
    );

    expect(response.status).toBe(200);
  });
});

describe('a preview clip', () => {
  it('sends the whole clip when no range is asked for', async () => {
    const { app } = build();

    const response = await app.request(`/api/media/${MEDIA_ID}/preview`);

    expect(response.status).toBe(200);
    expect(response.headers.get('accept-ranges')).toBe('bytes');
    expect(response.headers.get('content-range')).toBeNull();
  });

  it('passes a range on to the media service rather than slicing here', async () => {
    const { app } = build();

    const response = await app.request(`/api/media/${MEDIA_ID}/preview`, {
      headers: { range: 'bytes=0-3' },
    });

    expect(response.status).toBe(206);
    expect(response.headers.get('content-range')).toBe('bytes 0-3/4');
  });

  it('answers 404 for an item with no preview', async () => {
    const { app } = build();

    const response = await app.request(`/api/media/${MISSING_ID}/preview`);

    expect(response.status).toBe(404);
  });

  it('passes the length on so a player knows how much is coming', async () => {
    const { app } = build();

    const response = await app.request(`/api/media/${MEDIA_ID}/preview`);

    expect(response.headers.get('content-length')).toBe('4');
    expect(await response.text()).toBe('clip');
  });
});

describe('a file served directly', () => {
  it('forwards the clip whole, with its length', async () => {
    const { app } = build();

    const response = await app.request(`/api/playback/${MEDIA_ID}/file`);

    expect(response.status).toBe(200);
    expect(response.headers.get('accept-ranges')).toBe('bytes');
    expect(response.headers.get('content-length')).toBe('4');
    expect(await response.text()).toBe('film');
  });

  it('answers 404 for an item that does not exist', async () => {
    const { app } = build();

    const response = await app.request(`/api/playback/${MISSING_ID}/file`);

    expect(response.status).toBe(404);
  });
});

describe('trickplay', () => {
  it('reports where the seek-bar previews live', async () => {
    const { app } = build();

    const response = await app.request(post(`/api/playback/${MEDIA_ID}/trickplay`, {}));

    const body = z
      .object({ url: z.string(), tileWidth: z.number(), tileHeight: z.number() })
      .parse(await response.json());

    expect(response.status).toBe(200);
    expect(body.url).toContain('.vtt');
    expect(body).toMatchObject({ tileWidth: 320, tileHeight: 180 });
  });

  it('refuses previews for an item that does not exist', async () => {
    const { app } = build();

    const response = await app.request(post(`/api/playback/${MISSING_ID}/trickplay`, {}));

    expect(response.status).toBe(404);
  });

  it('serves the index the url points at', async () => {
    const { app } = build();

    const started = await app.request(post(`/api/playback/${MEDIA_ID}/trickplay`, {}));
    const { url } = z.object({ url: z.string() }).parse(await started.json());

    const response = await app.request(new Request(`${BASE}${url}`));

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/vtt');
    expect(await response.text()).toContain('WEBVTT');
    expect(response.headers.get('cache-control')).toBe('private, max-age=86400');
  });

  it('answers with a not found rather than an empty body for a missing sheet', async () => {
    const { app } = build();

    const response = await app.request(
      new Request(`${BASE}/api/playback/trickplay/thumbs/sheet-999.jpg`),
    );

    expect(response.status).toBe(404);
  });

  describe('audio tracks', () => {
    it('starts an ordinary session when no track was asked for', async () => {
      const { app } = build();

      const response = await app.request(
        post(`/api/playback/${MEDIA_ID}/session`, { deviceProfile: modestProfile }),
      );
      const body = StartSchema.parse(await response.json());

      expect(body.sessionId).not.toContain('audio');
    });

    it('starts a different session for a different track', async () => {
      const { app } = build();

      const response = await app.request(
        post(`/api/playback/${MEDIA_ID}/session`, {
          deviceProfile: modestProfile,
          audioStreamIndex: 2,
        }),
      );
      const body = StartSchema.parse(await response.json());

      expect(response.status).toBe(200);
      expect(body.sessionId).toContain('audio-2');
    });

    it('refuses a track index that is not one', async () => {
      const { app } = build();

      const response = await app.request(
        post(`/api/playback/${MEDIA_ID}/session`, {
          deviceProfile: modestProfile,
          audioStreamIndex: -1,
        }),
      );

      expect(response.status).toBe(400);
    });

    it('documents the choice in the specification', async () => {
      const { app } = build();
      const body = await (await app.request(`${BASE}/api/openapi.json`)).json();

      expect(body).toHaveProperty([
        'components',
        'schemas',
        'PlaybackStartRequest',
        'properties',
        'audioStreamIndex',
      ]);
    });

    it('takes the track in a language asked to be heard', async () => {
      const { app } = build();

      const heard = async (audioLanguage: string) =>
        StartSchema.parse(
          await (
            await app.request(
              post(`/api/playback/${ANIME_ID}/session`, {
                deviceProfile: modestProfile,
                audioLanguage,
              }),
            )
          ).json(),
        ).plan.audio.streamIndex;

      await expect(heard('en')).resolves.toBe(1);
      await expect(heard('ja')).resolves.toBe(2);
    });

    it('refuses a language that cannot be one', async () => {
      const { app } = build();

      const response = await app.request(
        post(`/api/playback/${ANIME_ID}/session`, {
          deviceProfile: modestProfile,
          audioLanguage: '',
        }),
      );

      expect(response.status).toBe(400);
    });

    it('explains the plan in a language asked to be heard', async () => {
      const { app } = build();

      const response = await app.request(
        post(`/api/playback/${ANIME_ID}/explain`, {
          deviceProfile: modestProfile,
          audioLanguage: 'eng',
        }),
      );

      expect(ExplainSchema.parse(await response.json()).plan.audio.streamIndex).toBe(1);
    });

    it('documents the language in the specification', async () => {
      const { app } = build();
      const body = await (await app.request(`${BASE}/api/openapi.json`)).json();

      expect(body).toHaveProperty([
        'components',
        'schemas',
        'PlaybackStartRequest',
        'properties',
        'audioLanguage',
      ]);
    });
  });
});

describe('quality steps', () => {
  it('forces a resolution and bitrate clamp the device alone would not require', async () => {
    const { app } = build();

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/session`, {
        deviceProfile: capableProfile,
        requestedQuality: '720p',
      }),
    );
    const body = StartSchema.parse(await response.json());

    expect(body.plan.video).toMatchObject({
      kind: 'transcode',
      maxWidth: 1280,
      maxHeight: 720,
      maxBitrateKbps: 2500,
    });
    expect(body.plan.video.reason.code).toBe('UserForcedTranscode');
  });

  it('leaves audio alone at 720p', async () => {
    const { app } = build();

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/session`, {
        deviceProfile: capableProfile,
        requestedQuality: '720p',
      }),
    );
    const body = StartSchema.parse(await response.json());

    expect(body.plan.audio.kind).toBe('passthrough');
  });

  it('compresses audio below 720p', async () => {
    const { app } = build();

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/session`, {
        deviceProfile: capableProfile,
        requestedQuality: '480p',
      }),
    );
    const body = StartSchema.parse(await response.json());

    expect(body.plan.audio).toMatchObject({ kind: 'transcode', maxBitrateKbps: 128 });
    expect(body.plan.audio.reason.code).toBe('UserForcedTranscode');
  });

  it('treats a step that would not reduce anything as Original', async () => {
    const { app } = build();

    const response = await app.request(
      post(`/api/playback/${MODEST_MEDIA_ID}/session`, {
        deviceProfile: capableProfile,
        requestedQuality: '1080p',
      }),
    );
    const body = StartSchema.parse(await response.json());

    expect(body.mode).toBe('DirectPlay');
    expect(body.plan.video.kind).toBe('passthrough');
    expect(body.plan.audio.kind).toBe('passthrough');
  });

  it('documents the choice in the specification', async () => {
    const { app } = build();
    const body = await (await app.request(`${BASE}/api/openapi.json`)).json();

    expect(body).toHaveProperty([
      'components',
      'schemas',
      'PlaybackStartRequest',
      'properties',
      'requestedQuality',
    ]);
  });
});

describe('serving the file itself', () => {
  it('sends the whole file when nothing was asked for in particular', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/playback/${MEDIA_ID}/file`);

    expect(response.status).toBe(200);
    expect(response.headers.get('accept-ranges')).toBe('bytes');
    expect(response.headers.get('content-type')).toBe('video/mp4');
  });

  it('sends only the part that was asked for, so seeking does not fetch the film', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/playback/${MEDIA_ID}/file`, {
      headers: { range: 'bytes=0-3' },
    });

    expect(response.status).toBe(206);
    expect(response.headers.get('content-range')).toBe('bytes 0-3/4');
  });

  it('has no file for something that is not in the library', async () => {
    const { app } = build();

    const response = await app.request(
      `${BASE}/api/playback/22222222-2222-4222-8222-222222222222/file`,
    );

    expect(response.status).toBe(404);
  });
});

describe('the seek-bar previews', () => {
  it('draws a single frame at a moment in the film', async () => {
    const { app } = build();

    const response = await app.request(
      `${BASE}/api/playback/${MEDIA_ID}/frame?seconds=30&width=320`,
    );

    expect(response.status).toBe(200);
  });

  it('has no frame for something that is not in the library', async () => {
    const { app } = build();

    const response = await app.request(
      `${BASE}/api/playback/22222222-2222-4222-8222-222222222222/frame?seconds=30&width=320`,
    );

    expect(response.status).toBe(404);
  });

  it('sends a preview clip whole', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}/preview`);

    expect(response.status).toBe(200);
  });

  it('sends the part of a preview clip that was asked for', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}/preview`, {
      headers: { range: 'bytes=0-3' },
    });

    expect(response.status).toBe(206);
    expect(response.headers.get('content-range')).toBe('bytes 0-3/4');
  });

  it('has no clip for something that is not in the library', async () => {
    const { app } = build();

    const response = await app.request(
      `${BASE}/api/media/22222222-2222-4222-8222-222222222222/preview`,
    );

    expect(response.status).toBe(404);
  });

  it('offers a sheet of thumbnails, and the index that places them', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/playback/${MEDIA_ID}/trickplay`, {
      method: 'POST',
      headers: { origin: BASE },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: 'thumbs' });
  });
});

/**
 * A server with a library and presence, a tab connected to it, for the questions about what a
 * session made ready ahead tells presence.
 *
 * @returns The app and presence.
 */
const withPresence = () => {
  const presence = createPresenceService();
  const { auth, settings, store } = createMemoryAuth();
  const permissions = createMemoryPermissionService();
  const app = signedInApp(
    createApp({
      auth,
      settings,
      permissions,
      countUsers: () => Promise.resolve(1),
      promoteToAdmin: () => Promise.resolve(null),
      library: createMemoryLibraryService({
        libraries: [],
        media: [
          {
            ...hdrMedia,
            libraryId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
            audioStreams: [],
            addedAt: '2026-08-10T00:00:00.000Z',
            metadata: { hasPoster: true, hasBackdrop: false, hasLogo: false },
          },
        ],
      }),
      subtitles: createMemorySubtitleService(),
      segments: createMemorySegmentService(),
      progress: createMemoryWatchProgressService(),
      favourites: createMemoryFavouriteService(),
      ratings: createMemoryRatingService(),
      playback: createMemoryPlaybackService({ media: { [MEDIA_ID]: hdrMedia }, sessions: {} }),
      presence,
    }),
    { auth, store, permissions, isAdministrator: true },
  );

  presence.connect({
    clientId: 'tab-1',
    socketId: 'socket-1',
    accountId: null,
    profileId: null,
    profileName: null,
    deviceLabel: 'Chrome on macOS',
    send: () => {},
  });

  return { app, presence };
};

describe('the next episode made ready ahead', () => {
  it('says whether the next episode should follow on with no gap, which it does unless turned off', async () => {
    const { app } = build();

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/session`, { deviceProfile: modestProfile }),
    );

    expect(await response.json()).toMatchObject({ playsEpisodesGapless: true });
  });

  it('is not shown playing until the client says it has begun', async () => {
    const { app, presence } = withPresence();

    const started = StartSchema.parse(
      await (
        await app.request(
          post(`/api/playback/${MEDIA_ID}/session`, {
            deviceProfile: capableProfile,
            clientId: 'tab-1',
            isReadiedAhead: true,
          }),
        )
      ).json(),
    );

    expect(presence.list()[0]?.playback ?? null).toBeNull();

    const begun = await app.request(
      post(`/api/playback/session/${started.sessionId}/begin?clientId=tab-1`, {}),
    );

    expect(begun.status).toBe(204);
    expect(presence.list()[0]?.playback).toMatchObject({
      mediaId: MEDIA_ID,
      mediaTitle: 'Arrival',
    });
  });

  it('begins a session made ready ahead only once', async () => {
    const { app } = withPresence();

    const started = StartSchema.parse(
      await (
        await app.request(
          post(`/api/playback/${MEDIA_ID}/session`, {
            deviceProfile: capableProfile,
            clientId: 'tab-1',
            isReadiedAhead: true,
          }),
        )
      ).json(),
    );

    await app.request(post(`/api/playback/session/${started.sessionId}/begin?clientId=tab-1`, {}));

    const again = await app.request(
      post(`/api/playback/session/${started.sessionId}/begin?clientId=tab-1`, {}),
    );

    expect(again.status).toBe(404);
  });

  it('refuses to begin a session that was never made ready ahead', async () => {
    const { app } = withPresence();

    const started = StartSchema.parse(
      await (
        await app.request(
          post(`/api/playback/${MEDIA_ID}/session`, {
            deviceProfile: capableProfile,
            clientId: 'tab-1',
          }),
        )
      ).json(),
    );

    const response = await app.request(
      post(`/api/playback/session/${started.sessionId}/begin?clientId=tab-1`, {}),
    );

    expect(response.status).toBe(404);
  });
});

describe('telling presence what is being watched', () => {
  it('records what a tab started, so an admin can see it', async () => {
    const presence = createPresenceService();
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();

    const app = signedInApp(
      createApp({
        auth,
        settings,
        permissions,
        countUsers: () => Promise.resolve(1),
        promoteToAdmin: () => Promise.resolve(null),
        library: createMemoryLibraryService({
          libraries: [],
          media: [
            {
              id: MEDIA_ID,
              libraryId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
              title: 'Arrival',
              year: 2016,
              container: 'mkv',
              durationSeconds: 7200,
              videoCodec: 'hevc',
              videoRange: 'HDR10',
              videoBitDepth: 8,
              canCopySegments: true,
              videoIsInterlaced: false,
              width: 3840,
              height: 2160,
              bitrateKbps: 24000,
              audioStreams: [],
              subtitleStreams: [],
              addedAt: '2026-08-10T00:00:00.000Z',
              metadata: { hasPoster: true, hasBackdrop: false, hasLogo: false },
            },
          ],
        }),
        subtitles: createMemorySubtitleService(),
        segments: createMemorySegmentService(),
        progress: createMemoryWatchProgressService(),
        favourites: createMemoryFavouriteService(),
        ratings: createMemoryRatingService(),
        playback: createMemoryPlaybackService({
          media: { [MEDIA_ID]: hdrMedia },
          sessions: {},
        }),
        presence,
      }),
      { auth, store, permissions, isAdministrator: true },
    );

    presence.connect({
      clientId: 'tab-1',
      socketId: 'socket-1',
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: 'Chrome on macOS',
      send: () => {},
    });

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/session`, {
        deviceProfile: capableProfile,
        clientId: 'tab-1',
      }),
    );

    expect(response.status).toBe(200);
    expect(presence.list()[0]?.playback).toMatchObject({
      mediaId: MEDIA_ID,
      mediaTitle: 'Arrival',
      hasPoster: true,
    });
  });

  it('says nothing to presence about a tab that never said which one it is', async () => {
    const { app } = build();

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/session`, { deviceProfile: capableProfile }),
    );

    expect(response.status).toBe(200);
  });

  it('tells presence a conversion is a conversion, not a direct play', async () => {
    const inTheLibrary: MediaDetail = {
      id: MEDIA_ID,
      libraryId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      title: 'Arrival',
      year: 2016,
      container: 'mkv',
      durationSeconds: 7200,
      videoCodec: 'hevc',
      videoRange: 'HDR10',
      videoBitDepth: 8,
      canCopySegments: true,
      videoIsInterlaced: false,
      width: 3840,
      height: 2160,
      bitrateKbps: 24000,
      audioStreams: [],
      subtitleStreams: [],
      addedAt: '2026-08-10T00:00:00.000Z',
      metadata: { hasPoster: false, hasBackdrop: true, hasLogo: false },
    };

    const presence = createPresenceService();
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();

    const app = signedInApp(
      createApp({
        auth,
        settings,
        permissions,
        countUsers: () => Promise.resolve(1),
        promoteToAdmin: () => Promise.resolve(null),
        library: createMemoryLibraryService({ libraries: [], media: [inTheLibrary] }),
        subtitles: createMemorySubtitleService(),
        segments: createMemorySegmentService(),
        progress: createMemoryWatchProgressService(),
        favourites: createMemoryFavouriteService(),
        ratings: createMemoryRatingService(),
        playback: createMemoryPlaybackService({
          media: { [MEDIA_ID]: hdrMedia },
          sessions: {},
        }),
        presence,
      }),
      { auth, store, permissions, isAdministrator: true },
    );

    presence.connect({
      clientId: 'tab-1',
      socketId: 'socket-1',
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: 'Chrome on macOS',
      send: () => {},
    });

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/session`, {
        deviceProfile: modestProfile,
        clientId: 'tab-1',
      }),
    );

    expect(response.status).toBe(200);
    expect(presence.list()[0]?.playback).toMatchObject({
      mode: 'transcode',
      hasBackdrop: true,
    });
  });

  it('says nothing to presence about an item the library does not hold', async () => {
    const presence = createPresenceService();
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();

    const app = signedInApp(
      createApp({
        auth,
        settings,
        permissions,
        countUsers: () => Promise.resolve(1),
        promoteToAdmin: () => Promise.resolve(null),
        library: createMemoryLibraryService(),
        subtitles: createMemorySubtitleService(),
        segments: createMemorySegmentService(),
        progress: createMemoryWatchProgressService(),
        favourites: createMemoryFavouriteService(),
        ratings: createMemoryRatingService(),
        playback: createMemoryPlaybackService({
          media: { [MEDIA_ID]: hdrMedia },
          sessions: {},
        }),
        presence,
      }),
      { auth, store, permissions, isAdministrator: true },
    );

    presence.connect({
      clientId: 'tab-1',
      socketId: 'socket-1',
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: 'Chrome on macOS',
      send: () => {},
    });

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/session`, {
        deviceProfile: capableProfile,
        clientId: 'tab-1',
      }),
    );

    expect(response.status).toBe(200);
    expect(presence.list()[0]?.playback).toBeNull();
  });

  it('passes on a failure the media service reported, rather than a session', async () => {
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();
    const playback = createMemoryPlaybackService({
      media: { [MEDIA_ID]: hdrMedia },
      sessions: {},
    });

    const app = signedInApp(
      createApp({
        auth,
        settings,
        permissions,
        countUsers: () => Promise.resolve(1),
        promoteToAdmin: () => Promise.resolve(null),
        library: createMemoryLibraryService(),
        subtitles: createMemorySubtitleService(),
        segments: createMemorySegmentService(),
        progress: createMemoryWatchProgressService(),
        favourites: createMemoryFavouriteService(),
        ratings: createMemoryRatingService(),
        playback: {
          ...playback,
          start: () =>
            Promise.resolve({
              kind: 'failed',
              reason: verbatimMessage('ffmpeg would not start'),
              problem: 'unknown',
            }),
        },
      }),
      { auth, store, permissions, isAdministrator: true },
    );

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/session`, { deviceProfile: capableProfile }),
    );

    expect(response.status).toBe(500);
    expect(await response.json()).toMatchObject({
      error: 'ffmpeg would not start',
      problem: 'unknown',
    });
  });
});

/**
 * An administrator held to a quality, over playback that notes what it was asked.
 *
 * @param maxQuality - The highest quality they may stream.
 * @param fits - Whether a file served directly fits their limit.
 * @returns The signed-in application and the playback behind it.
 */
const heldToAQuality = async (maxQuality: QualityStepId, fits = true) => {
  const { auth, settings, store } = createMemoryAuth();
  const permissions = createMemoryPermissionService();
  const memory = createMemoryPlaybackService({
    media: { [MEDIA_ID]: hdrMedia, [MODEST_MEDIA_ID]: modestMedia },
    sessions: {},
  });
  const playback = {
    ...memory,
    explain: vi.fn<PlaybackService['explain']>(memory.explain),
    start: vi.fn<PlaybackService['start']>(memory.start),
    fitsLimit: vi.fn<PlaybackService['fitsLimit']>(() => Promise.resolve(fits)),
  };

  const app = signedInApp(
    createApp({
      auth,
      settings,
      permissions,
      countUsers: () => Promise.resolve(1),
      promoteToAdmin: () => Promise.resolve(null),
      library: createMemoryLibraryService(),
      subtitles: createMemorySubtitleService(),
      segments: createMemorySegmentService(),
      progress: createMemoryWatchProgressService(),
      favourites: createMemoryFavouriteService(),
      ratings: createMemoryRatingService(),
      playback,
    }),
    { auth, store, permissions, isAdministrator: true },
  );

  await app.request(`${BASE}/api/account/stream-limit`);
  await settings.write({
    streamLimits: {
      accounts: {
        [store.user[0]?.id ?? '']: {
          maxBitrateKbps: null,
          maxStreams: null,
          maxQuality,
          limitsDownloads: false,
        },
      },
      roles: {},
    },
  });

  return { app, playback };
};

describe('somebody held to a quality', () => {
  it('has a quality asked above it explained at the limit instead', async () => {
    const { app, playback } = await heldToAQuality('720p');

    await app.request(
      post(`/api/playback/${MEDIA_ID}/explain`, {
        deviceProfile: capableProfile,
        requestedQuality: '2160p',
      }),
    );

    expect(playback.explain).toHaveBeenCalledWith(MEDIA_ID, expect.anything(), '720p', undefined);
  });

  it('keeps a quality asked within it', async () => {
    const { app, playback } = await heldToAQuality('720p');

    await app.request(
      post(`/api/playback/${MEDIA_ID}/explain`, {
        deviceProfile: capableProfile,
        requestedQuality: '480p',
      }),
    );

    expect(playback.explain).toHaveBeenCalledWith(MEDIA_ID, expect.anything(), '480p', undefined);
  });

  it('starts at the limit, and tells playback the ceiling so no rung is offered above it', async () => {
    const { app, playback } = await heldToAQuality('720p');

    const response = await app.request(
      post(`/api/playback/${MEDIA_ID}/session`, {
        deviceProfile: capableProfile,
        requestedQuality: '1080p',
      }),
    );

    expect(response.status).toBe(200);
    expect(playback.start.mock.calls[0]?.[4]).toBe('720p');
    expect(playback.start.mock.calls[0]?.[14]).toBe('720p');
  });

  it('starts at the limit where no quality was asked for', async () => {
    const { app, playback } = await heldToAQuality('1080p');

    await app.request(post(`/api/playback/${MEDIA_ID}/session`, { deviceProfile: capableProfile }));

    expect(playback.start.mock.calls[0]?.[4]).toBe('1080p');
    expect(playback.start.mock.calls[0]?.[14]).toBe('1080p');
  });

  it('is refused a file served directly that is above it', async () => {
    const { app, playback } = await heldToAQuality('720p', false);

    const response = await app.request(`${BASE}/api/playback/${MEDIA_ID}/file`);

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      code: 'error.playback.thatIsAboveTheQualityYou',
    });
    expect(playback.fitsLimit).toHaveBeenCalledWith(
      MEDIA_ID,
      null,
      expect.objectContaining({ maxQuality: '720p', maxBitrateKbps: null }),
    );
  });

  it('is served a file directly that is within it', async () => {
    const { app } = await heldToAQuality('2160p', true);

    const response = await app.request(`${BASE}/api/playback/${MEDIA_ID}/file`);

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('film');
  });
});
