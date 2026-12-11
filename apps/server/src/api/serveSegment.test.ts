import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createApp } from '@ValenceServer/App';
import { createMemoryPermissionService } from '@ValenceServer/auth/createMemoryPermissionService';
import { createMemoryAuth } from '@ValenceServer/auth/createMemoryAuth';
import { signedInApp, TEST_ORIGIN } from '@ValenceServer/auth/signUpForTest';
import { createMemoryLibraryService } from '@ValenceServer/library/createMemoryLibraryService';
import { createMemoryPlaybackService } from '@ValenceServer/playback/createMemoryPlaybackService';
import { createMemorySegmentService } from '@ValenceServer/segments/createMemorySegmentService';
import { createMemorySubtitleService } from '@ValenceServer/subtitles/createMemorySubtitleService';
import { createMemoryWatchProgressService } from '@ValenceServer/progress/createMemoryWatchProgressService';
import { createMemoryFavouriteService } from '@ValenceServer/favourites/createMemoryFavouriteService';
import { createMemoryRatingService } from '@ValenceServer/ratings/createMemoryRatingService';
import { SegmentMarkerListSchema } from '@ValenceContracts/schemas/SegmentMarker';
import type { MediaDetail } from '@ValenceContracts/schemas/Library';

const MEDIA_ID = '9c858901-8a57-4791-81fe-4c455b099bc9';
const MISSING_ID = '0f0e0d0c-0b0a-4908-8706-050403020100';
const SHORT_ID = '5d1c1d2e-3f40-4a51-8b62-7c83d94ea5f6';
const LIBRARY_ID = '2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f';

const FILM: MediaDetail = {
  id: MEDIA_ID,
  libraryId: LIBRARY_ID,
  title: 'Arrival',
  year: 2016,
  container: 'mkv',
  durationSeconds: 7200,
  videoCodec: 'hevc',
  videoRange: 'SDR',
  videoBitDepth: 8,
  canCopySegments: true,
  videoIsInterlaced: false,
  width: 1920,
  height: 1080,
  bitrateKbps: 8000,
  audioStreams: [],
  subtitleStreams: [],
  addedAt: '2026-08-10T00:00:00.000Z',
  metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false },
};

const CHAPTERS = [
  { title: 'Opening', startSeconds: 0, endSeconds: 600 },
  { title: null, startSeconds: 600, endSeconds: 7200 },
];

const INTRO = {
  kind: 'intro' as const,
  startSeconds: 30,
  endSeconds: 90,
  source: 'fingerprint' as const,
};

const AnswerSchema = z.object({
  chapters: z.array(
    z.object({ title: z.string().nullable(), startSeconds: z.number(), endSeconds: z.number() }),
  ),
});

const SegmentsSchema = z.object({
  segments: z.array(
    z.object({
      kind: z.string(),
      startSeconds: z.number(),
      endSeconds: z.number(),
      source: z.string(),
    }),
  ),
});

const build = (isAdministrator = false) => {
  const { auth, settings, store } = createMemoryAuth();
  const permissions = createMemoryPermissionService();

  return signedInApp(
    createApp({
      auth,
      settings,
      permissions,
      countUsers: () => Promise.resolve(1),
      promoteToAdmin: () => Promise.resolve(null),
      library: createMemoryLibraryService({
        libraries: [
          {
            id: LIBRARY_ID,
            name: 'Films',
            kind: 'movies',
            path: '/media/films',
            itemCount: 1,
            lastScannedAt: null,
            defaultAudioLanguage: null,
            filesAtOnce: null,
            takesRequests: true,
            requestProfileId: null,
            requestPath: null,
            keepsShowsTogether: true,
            higherProfileAsks: 'ask',
            coverShape: 'square',
          },
        ],
        media: [FILM, { ...FILM, id: SHORT_ID, durationSeconds: 60 }],
      }),
      playback: createMemoryPlaybackService(),
      segments: createMemorySegmentService({ [MEDIA_ID]: [INTRO] }, { [MEDIA_ID]: CHAPTERS }, [
        [MEDIA_ID, SHORT_ID],
      ]),
      subtitles: createMemorySubtitleService({}),
      progress: createMemoryWatchProgressService(),
      favourites: createMemoryFavouriteService(),
      ratings: createMemoryRatingService(),
    }),
    { auth, store, permissions, isAdministrator },
  );
};

describe('the timeline of an item', () => {
  it('lists the chapters its file marks, named where the file names them', async () => {
    const answer = await build().request(`${TEST_ORIGIN}/api/media/${MEDIA_ID}/chapters`);

    expect(answer.status).toBe(200);
    expect(AnswerSchema.parse(await answer.json()).chapters).toEqual(CHAPTERS);
  });

  it('lists the stretches it can skip', async () => {
    const answer = await build().request(`${TEST_ORIGIN}/api/media/${MEDIA_ID}/segments`);

    expect(SegmentsSchema.parse(await answer.json()).segments).toEqual([
      expect.objectContaining({ kind: 'intro' }),
    ]);
  });

  it('shows an administrator what was detected beneath each kind of stretch, and nobody else', async () => {
    const answer = await build(true).request(
      `${TEST_ORIGIN}/api/media/${MEDIA_ID}/segments/markers`,
    );

    expect(answer.status).toBe(200);
    expect(SegmentMarkerListSchema.parse(await answer.json()).markers[0]).toEqual({
      kind: 'intro',
      detected: { startSeconds: 30, endSeconds: 90, origin: 'fingerprint' },
      manual: null,
      isTurnedOff: false,
    });
    expect(
      (await build().request(`${TEST_ORIGIN}/api/media/${MEDIA_ID}/segments/markers`)).status,
    ).toBe(404);
    expect(
      (await build(true).request(`${TEST_ORIGIN}/api/media/${MISSING_ID}/segments/markers`)).status,
    ).toBe(404);
  });

  it('plays an intro set by hand over the detected one, and the detected one again once it is cleared', async () => {
    const app = build(true);
    const listed = async () =>
      SegmentsSchema.parse(
        await (await app.request(`${TEST_ORIGIN}/api/media/${MEDIA_ID}/segments`)).json(),
      ).segments;
    const set = await app.request(`${TEST_ORIGIN}/api/media/${MEDIA_ID}/segments/markers/intro`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ span: { startSeconds: 25, endSeconds: 85.5 } }),
    });

    expect(set.status).toBe(200);
    expect(SegmentMarkerListSchema.parse(await set.json()).markers[0]).toMatchObject({
      detected: { startSeconds: 30, endSeconds: 90 },
      manual: { startSeconds: 25, endSeconds: 85.5 },
    });
    await expect(listed()).resolves.toEqual([
      { kind: 'intro', startSeconds: 25, endSeconds: 85.5, source: 'manual' },
    ]);

    const cleared = await app.request(
      `${TEST_ORIGIN}/api/media/${MEDIA_ID}/segments/markers/intro`,
      { method: 'DELETE' },
    );

    expect(cleared.status).toBe(200);
    await expect(listed()).resolves.toEqual([INTRO]);
  });

  it('turns a stretch off, so nothing of it is skipped', async () => {
    const app = build(true);

    await app.request(`${TEST_ORIGIN}/api/media/${MEDIA_ID}/segments/markers/intro`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ span: null }),
    });

    const answer = await app.request(`${TEST_ORIGIN}/api/media/${MEDIA_ID}/segments`);

    expect(SegmentsSchema.parse(await answer.json()).segments).toEqual([]);
  });

  it('sets an intro on every episode of the season it fits in', async () => {
    const answer = await build(true).request(
      `${TEST_ORIGIN}/api/media/${MEDIA_ID}/segments/markers/intro`,
      {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ span: { startSeconds: 0, endSeconds: 45 }, isWholeSeason: true }),
      },
    );

    expect(SegmentMarkerListSchema.parse(await answer.json()).files).toBe(2);

    const longer = await build(true).request(
      `${TEST_ORIGIN}/api/media/${MEDIA_ID}/segments/markers/credits`,
      {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          span: { startSeconds: 7000, endSeconds: 7200 },
          isWholeSeason: true,
        }),
      },
    );

    expect(SegmentMarkerListSchema.parse(await longer.json()).files).toBe(1);
  });

  it('refuses a stretch that ends before it starts, or past the end of the file', async () => {
    const put = (span: object) =>
      build(true).request(`${TEST_ORIGIN}/api/media/${MEDIA_ID}/segments/markers/intro`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ span }),
      });

    expect((await put({ startSeconds: 50, endSeconds: 10 })).status).toBe(400);
    expect((await put({ startSeconds: 7000, endSeconds: 7300 })).status).toBe(400);
  });

  it('lets nobody else change them', async () => {
    const app = build();

    expect(
      (
        await app.request(`${TEST_ORIGIN}/api/media/${MEDIA_ID}/segments/markers/intro`, {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ span: null }),
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await app.request(`${TEST_ORIGIN}/api/media/${MEDIA_ID}/segments/markers/intro`, {
          method: 'DELETE',
        })
      ).status,
    ).toBe(404);
  });

  it('says there is no such item rather than listing nothing', async () => {
    const answer = await build().request(`${TEST_ORIGIN}/api/media/${MISSING_ID}/chapters`);

    expect(answer.status).toBe(404);
  });
});
