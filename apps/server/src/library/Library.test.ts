import { z } from 'zod';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '@ValenceServer/App';
import { createMemoryAuth } from '@ValenceServer/auth/createMemoryAuth';
import { signedInApp } from '@ValenceServer/auth/signUpForTest';
import { createMemoryPermissionService } from '@ValenceServer/auth/createMemoryPermissionService';
import { createMemoryLibraryService } from './createMemoryLibraryService';
import { createMemoryWatchProgressService } from '@ValenceServer/progress/createMemoryWatchProgressService';
import { createMemoryFavouriteService } from '@ValenceServer/favourites/createMemoryFavouriteService';
import { createMemoryRatingService } from '@ValenceServer/ratings/createMemoryRatingService';
import { createMemorySegmentService } from '@ValenceServer/segments/createMemorySegmentService';
import { createMemorySubtitleService } from '@ValenceServer/subtitles/createMemorySubtitleService';
import { createMemoryPlaybackService } from '@ValenceServer/playback/createMemoryPlaybackService';
import { MediaSummarySchema } from '@ValenceContracts/schemas/Library';
import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import type { MediaDetail } from '@ValenceContracts/schemas/Library';
import { asTheServer } from '@ValenceServer/visibility/asTheServer';

const ErrorSchema = z.object({ error: z.string() });

const BASE = 'http://localhost:8420';
const LIBRARY_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const MEDIA_ID = '9c858901-8a57-4791-81fe-4c455b099bc9';

const detail = (overrides: Partial<MediaDetail> = {}): MediaDetail => ({
  id: MEDIA_ID,
  libraryId: LIBRARY_ID,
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
  addedAt: '2026-08-10T00:00:00.000Z',
  metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false },
  ...overrides,
});

/**
 * An episode of a series, which is what an item is when its metadata names one — there is no other
 * kind of show.
 */
const episodeOf = ({
  id = MEDIA_ID,
  title = 'Yuki’s World',
  seasonNumber = 1,
  episodeNumber = 1,
}: { id?: string; title?: string; seasonNumber?: number; episodeNumber?: number } = {}) =>
  detail({
    id,
    title,
    metadata: {
      hasPoster: false,
      hasBackdrop: false,
      hasLogo: false,
      seriesTitle: 'A Sign of Affection',
      seasonNumber,
      episodeNumber,
    },
  });

const LeftOutChangeSchema = z.object({ leftOut: z.object({ id: z.string() }) });

const build = (
  media: MediaDetail[] = [],
  isAdministrator = true,
  series: { id: string; title: string }[] = [],
) => {
  const { auth, settings, store } = createMemoryAuth();
  const library = createMemoryLibraryService({
    libraries: [
      {
        id: LIBRARY_ID,
        name: 'Films',
        kind: 'movies',
        path: '/media/films',
        itemCount: media.length,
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
    media,
    series,
  });

  const permissions = createMemoryPermissionService();

  const app = createApp({
    auth,
    settings,
    permissions,
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    library,
    subtitles: createMemorySubtitleService(),
    segments: createMemorySegmentService(),
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
    playback: createMemoryPlaybackService(),
  });

  return { app: signedInApp(app, { auth, store, permissions, isAdministrator }), library };
};

describe('library routes', () => {
  it('lists libraries with their item counts', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/libraries`);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject([{ name: 'Films', kind: 'movies', itemCount: 1 }]);
  });

  it("changes a library's forced default audio language", async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ defaultAudioLanguage: 'de' }),
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ id: LIBRARY_ID, defaultAudioLanguage: 'de' });
  });

  it("changes how many of a library's files are rendered at once", async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ defaultAudioLanguage: null, filesAtOnce: 1 }),
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ id: LIBRARY_ID, filesAtOnce: 1 });
  });

  it('leaves the number of files at once alone when a change does not mention it', async () => {
    const { app } = build([detail()]);

    await app.request(`${BASE}/api/libraries/${LIBRARY_ID}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ defaultAudioLanguage: null, filesAtOnce: 2 }),
    });

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ defaultAudioLanguage: 'de' }),
    });
    const body = await response.json();

    expect(body).toMatchObject({ defaultAudioLanguage: 'de', filesAtOnce: 2 });
  });

  it('refuses a number of files at once that is not one', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ defaultAudioLanguage: null, filesAtOnce: 0 }),
    });

    expect(response.status).toBe(400);
  });

  it('answers 404 when changing settings for a library that does not exist', async () => {
    const { app } = build([]);

    const response = await app.request(`${BASE}/api/libraries/${crypto.randomUUID()}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ defaultAudioLanguage: 'de' }),
    });

    expect(response.status).toBe(404);
  });

  it('queues preview regeneration rather than a full rescan', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/regenerate-previews`, {
      method: 'POST',
    });
    const body = await response.json();

    expect(response.status).toBe(202);
    expect(body).toMatchObject({ state: 'queued' });
  });

  it('answers 404 when regenerating previews for a library that does not exist', async () => {
    const { app } = build([]);

    const response = await app.request(
      `${BASE}/api/libraries/${crypto.randomUUID()}/regenerate-previews`,
      { method: 'POST' },
    );

    expect(response.status).toBe(404);
  });

  it('lists the items in a library', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items`);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ total: 1, items: [{ title: 'Arrival', year: 2016 }] });
  });

  it('says how large each file is, which is what a re-encode is weighed against', async () => {
    const { app } = build([detail({ sizeBytes: 70_000_000_000 })]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items`);
    const body = await response.json();

    expect(body).toMatchObject({ items: [{ sizeBytes: 70_000_000_000 }] });
  });

  it('returns summaries rather than stream detail in the list', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items`);
    const body = z
      .object({ items: z.array(z.record(z.string(), JsonValueSchema)) })
      .parse(await response.json());

    expect(body.items[0]).not.toHaveProperty('audioStreams');
    expect(MediaSummarySchema.safeParse(body.items[0]).success).toBe(true);
  });

  it('answers with particular items when they are named outright', async () => {
    const { app } = build([
      detail(),
      detail({ id: '11111111-1111-4111-8111-111111111111', title: 'Dune' }),
    ]);

    const response = await app.request(
      `${BASE}/api/libraries/${LIBRARY_ID}/items?ids=11111111-1111-4111-8111-111111111111`,
    );

    expect(await response.json()).toMatchObject({ items: [{ title: 'Dune' }] });
  });

  it('answers with nothing where the list of names is empty', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items?ids=`);

    expect(await response.json()).toMatchObject({ items: [] });
  });

  it('answers newest first when asked to', async () => {
    const { app } = build([
      detail({ title: 'Older', addedAt: '2020-01-01T00:00:00.000Z' }),
      detail({
        id: '11111111-1111-4111-8111-111111111111',
        title: 'Newer',
        addedAt: '2026-01-01T00:00:00.000Z',
      }),
    ]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items?order=newest`);
    const body = z
      .object({ items: z.array(z.object({ title: z.string() })) })
      .parse(await response.json());

    expect(body.items.map((item) => item.title)).toEqual(['Newer', 'Older']);
  });

  it('lists the series in a library, saying each one once', async () => {
    const { app } = build([
      episodeOf({ episodeNumber: 1 }),
      episodeOf({
        id: '11111111-1111-4111-8111-111111111111',
        title: 'To Affection',
        episodeNumber: 2,
      }),
    ]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/shows`);
    const body = z
      .object({
        shows: z.array(z.object({ id: z.string(), title: z.string(), episodeCount: z.number() })),
      })
      .parse(await response.json());

    expect(response.status).toBe(200);
    expect(body.shows).toMatchObject([
      { id: 'a-sign-of-affection', title: 'A Sign of Affection', episodeCount: 2 },
    ]);
  });

  it('does not call a film a series', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/shows`);

    expect(await response.json()).toMatchObject({ shows: [] });
  });

  it('reads one series, season by season', async () => {
    const { app } = build([
      episodeOf({ seasonNumber: 1, episodeNumber: 1 }),
      episodeOf({
        id: '11111111-1111-4111-8111-111111111111',
        seasonNumber: 2,
        episodeNumber: 1,
      }),
    ]);

    const response = await app.request(
      `${BASE}/api/libraries/${LIBRARY_ID}/shows/a-sign-of-affection`,
    );
    const body = z
      .object({
        title: z.string(),
        seasonCount: z.number(),
        seasons: z.array(z.object({ seasonNumber: z.number().nullable() })),
      })
      .parse(await response.json());

    expect(body.title).toBe('A Sign of Affection');
    expect(body.seasonCount).toBe(2);
    expect(body.seasons.map((season) => season.seasonNumber)).toEqual([1, 2]);
  });

  it('says so when there is no such series', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/shows/nothing-here`);

    expect(response.status).toBe(404);
  });

  it('says so when there is no such library', async () => {
    const { app } = build([detail()]);

    const response = await app.request(
      `${BASE}/api/libraries/11111111-2222-4333-8444-555555555555/shows`,
    );

    expect(response.status).toBe(404);
  });

  it('searches by title', async () => {
    const { app } = build([
      detail(),
      detail({ id: '11111111-1111-4111-8111-111111111111', title: 'Dune' }),
    ]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items?search=dun`);
    const body = await response.json();

    expect(body).toMatchObject({ total: 1, items: [{ title: 'Dune' }] });
  });

  it('finds a film by somebody in it', async () => {
    const { app } = build([
      detail(),
      detail({
        id: '11111111-1111-4111-8111-111111111111',
        title: 'Man on Fire',
        metadata: {
          hasPoster: false,
          hasBackdrop: false,
          hasLogo: false,
          cast: [{ personId: 5292, name: 'Denzel Washington', role: 'Creasy', imageUrl: null }],
        },
      }),
    ]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items?search=denzel`);

    expect(await response.json()).toMatchObject({ total: 1, items: [{ title: 'Man on Fire' }] });
  });

  it('finds a programme’s episodes by the name of the programme', async () => {
    const { app } = build([
      detail(),
      detail({
        id: '11111111-1111-4111-8111-111111111111',
        title: 'Pilot',
        metadata: {
          hasPoster: false,
          hasBackdrop: false,
          hasLogo: false,
          seriesTitle: 'Ted Lasso',
        },
      }),
    ]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items?search=lasso`);

    expect(await response.json()).toMatchObject({ total: 1, items: [{ title: 'Pilot' }] });
  });

  it('lists the genres anything is filed under', async () => {
    const { app } = build([
      detail({
        metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false, genres: ['Sci-Fi'] },
      }),
      detail({
        id: '11111111-1111-4111-8111-111111111111',
        metadata: {
          hasPoster: false,
          hasBackdrop: false,
          hasLogo: false,
          genres: ['Drama', 'Sci-Fi'],
        },
      }),
    ]);

    const response = await app.request(`${BASE}/api/library-facets`);

    expect(await response.json()).toMatchObject({ genres: ['Drama', 'Sci-Fi'] });
  });

  it('says what else there is to narrow by, from what is actually held', async () => {
    const { app } = build([
      detail({
        year: 1999,
        metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false, rating: 8.2 },
      }),
      detail({ id: '11111111-1111-4111-8111-111111111111', year: 2016 }),
    ]);

    const response = await app.request(`${BASE}/api/library-facets`);

    expect(await response.json()).toStrictEqual({
      genres: [],
      decades: [2010, 1990],
      maxRating: 8.2,
      audioLanguages: [],
      audioCodecs: ['atmos', 'truehd'],
      audioChannels: [8],
      occasions: [],
    });
  });

  it('keeps only what was made in the years asked for', async () => {
    const { app } = build([
      detail({ year: 1994 }),
      detail({ id: '11111111-1111-4111-8111-111111111111', title: 'Dune', year: 2021 }),
    ]);

    const response = await app.request(
      `${BASE}/api/libraries/${LIBRARY_ID}/items?yearFrom=1990&yearTo=1999`,
    );

    expect(await response.json()).toMatchObject({ total: 1, items: [{ title: 'Arrival' }] });
  });

  it('keeps only what holds the audio asked for, all of it on one track', async () => {
    const { app } = build([
      detail(),
      detail({
        id: '11111111-1111-4111-8111-111111111111',
        title: 'Dune',
        audioStreams: [
          {
            index: 1,
            codec: 'eac3',
            channels: 6,
            language: 'jpn',
            isDefault: true,
            isAtmos: false,
          },
        ],
      }),
    ]);

    const atmos = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items?audioCodecs=atmos`);
    const japanese = await app.request(
      `${BASE}/api/libraries/${LIBRARY_ID}/items?audioLanguages=jpn&audioChannels=6`,
    );
    const neither = await app.request(
      `${BASE}/api/libraries/${LIBRARY_ID}/items?audioLanguages=jpn&audioChannels=8`,
    );

    expect(await atmos.json()).toMatchObject({ total: 1, items: [{ title: 'Arrival' }] });
    expect(await japanese.json()).toMatchObject({ total: 1, items: [{ title: 'Dune' }] });
    expect(await neither.json()).toMatchObject({ total: 0 });
  });

  it('leaves out what nobody has rated when a rating floor is asked for', async () => {
    const { app } = build([
      detail({
        metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false, rating: 8.2 },
      }),
      detail({ id: '11111111-1111-4111-8111-111111111111', title: 'Dune' }),
    ]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items?minRating=8`);

    expect(await response.json()).toMatchObject({ total: 1, items: [{ title: 'Arrival' }] });
  });

  it('searches what a thing is about, not only what it is called', async () => {
    const { app } = build([
      detail({
        metadata: {
          hasPoster: false,
          hasBackdrop: false,
          hasLogo: false,
          overview: 'A linguist is asked to speak to the visitors.',
        },
      }),
      detail({ id: '11111111-1111-4111-8111-111111111111', title: 'Dune' }),
    ]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items?search=linguist`);

    expect(await response.json()).toMatchObject({ total: 1, items: [{ title: 'Arrival' }] });
  });

  it('combines what was asked rather than answering the last of it', async () => {
    const { app } = build([
      detail({
        year: 1994,
        metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false, rating: 6 },
      }),
      detail({
        id: '11111111-1111-4111-8111-111111111111',
        title: 'Dune',
        year: 1994,
        metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false, rating: 8.4 },
      }),
    ]);

    const response = await app.request(
      `${BASE}/api/libraries/${LIBRARY_ID}/items?yearFrom=1990&yearTo=1999&minRating=8`,
    );

    expect(await response.json()).toMatchObject({ total: 1, items: [{ title: 'Dune' }] });
  });

  it('pages through items', async () => {
    const { app } = build([
      detail(),
      detail({ id: '11111111-1111-4111-8111-111111111111', title: 'Dune' }),
    ]);

    const response = await app.request(
      `${BASE}/api/libraries/${LIBRARY_ID}/items?limit=1&offset=1`,
    );
    const body = await response.json();

    expect(body).toMatchObject({ total: 2, items: [{ title: 'Dune' }] });
  });

  it('rejects an oversized page request', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items?limit=5000`);

    expect(response.status).toBe(400);
  });

  it('reports an unknown library', async () => {
    const { app } = build();

    const response = await app.request(
      `${BASE}/api/libraries/00000000-0000-4000-8000-000000000000/items`,
    );

    expect(response.status).toBe(404);
  });

  it('reads one item in full', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}`);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      title: 'Arrival',
      audioStreams: [{ codec: 'truehd', isAtmos: true }],
    });
  });

  it('reports an unknown item', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/media/00000000-0000-4000-8000-000000000000`);

    expect(response.status).toBe(404);
  });

  it('leaves a file out of a library, lists it, and brings it back', async () => {
    const { app } = build();
    const LEFT_OUT = `${BASE}/api/libraries/${LIBRARY_ID}/left-out`;

    const left = await app.request(LEFT_OUT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ path: '/media/films/Broken.mkv', note: ' Stutters ' }),
    });
    const leftBody = await left.json();

    expect(left.status).toBe(201);
    expect(leftBody).toMatchObject({
      leftOut: { path: '/media/films/Broken.mkv', isFolder: false, note: 'Stutters' },
      jobId: `job-${LIBRARY_ID}`,
    });

    const listed = await app.request(LEFT_OUT);

    expect(await listed.json()).toMatchObject([{ path: '/media/films/Broken.mkv' }]);

    const back = await app.request(
      `${LEFT_OUT}/${LeftOutChangeSchema.parse(leftBody).leftOut.id}`,
      {
        method: 'DELETE',
      },
    );

    expect(back.status).toBe(200);
    expect(await (await app.request(LEFT_OUT)).json()).toEqual([]);
  });

  it('refuses to leave out what is not inside the library', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/left-out`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ path: '/media/music/Song.flac' }),
    });

    expect(response.status).toBe(400);
  });

  it('says when there is nothing like that to bring back', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/left-out/nothing`, {
      method: 'DELETE',
    });

    expect(response.status).toBe(404);
  });

  it('queues a scan rather than making the caller wait for it', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/scan`, {
      method: 'POST',
    });

    expect(response.status).toBe(202);
    expect(await response.json()).toMatchObject({ state: 'queued' });
  });

  it('queues an ordinary scan when force is not asked for', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/scan`, {
      method: 'POST',
    });

    expect(await response.json()).toMatchObject({ jobId: `job-${LIBRARY_ID}` });
  });

  it('queues a forced scan when asked to reprobe everything', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/scan?force=true`, {
      method: 'POST',
    });

    expect(response.status).toBe(202);
    expect(await response.json()).toMatchObject({ jobId: `job-${LIBRARY_ID}-force` });
  });

  it('treats force=false as an ordinary scan', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/scan?force=false`, {
      method: 'POST',
    });

    expect(await response.json()).toMatchObject({ jobId: `job-${LIBRARY_ID}` });
  });

  it('refuses a force value that is neither true nor false', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/scan?force=yes`, {
      method: 'POST',
    });

    expect(response.status).toBe(400);
  });

  it('reports how a queued scan is getting on', async () => {
    const { app } = build();

    const queued = z
      .object({ jobId: z.string(), state: z.string() })
      .parse(
        await (
          await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/scan`, { method: 'POST' })
        ).json(),
      );

    const response = await app.request(`${BASE}/api/libraries/scans/${queued.jobId}`);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ state: 'completed' });
  });

  it('reports scanning an unknown library', async () => {
    const { app } = build();

    const response = await app.request(
      `${BASE}/api/libraries/00000000-0000-4000-8000-000000000000/scan`,
      { method: 'POST' },
    );

    expect(response.status).toBe(404);
  });

  it('clears a library and queues a scan to repopulate it', async () => {
    const { app, library } = build([detail()]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/reset`, {
      method: 'POST',
    });

    expect(response.status).toBe(202);
    expect(await response.json()).toMatchObject({ state: 'queued' });

    const items = await library.listItems(asTheServer, LIBRARY_ID, { limit: 60, offset: 0 });
    expect(items?.items).toHaveLength(0);
  });

  it('reports resetting an unknown library', async () => {
    const { app } = build();

    const response = await app.request(
      `${BASE}/api/libraries/00000000-0000-4000-8000-000000000000/reset`,
      { method: 'POST' },
    );

    expect(response.status).toBe(404);
  });

  it('adds a library', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/libraries`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Shows', kind: 'shows', path: '/media/shows' }),
    });

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ name: 'Shows', kind: 'shows' });
  });

  it('rejects an unknown library kind', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/libraries`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Podcasts', kind: 'podcasts', path: '/media/podcasts' }),
    });

    expect(response.status).toBe(400);
  });

  it('documents the library endpoints in the specification', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/openapi.json`);
    const body = await response.json();

    expect(body).toHaveProperty(['paths', '/api/libraries', 'get']);
    expect(body).toHaveProperty(['paths', '/api/media/{id}', 'get']);
  });

  it('serves artwork from Valence rather than sending the browser to a catalogue', async () => {
    const { auth, settings, store } = createMemoryAuth();
    const app = signedInApp(
      createApp({
        auth,
        settings,
        countUsers: () => Promise.resolve(1),
        promoteToAdmin: () => Promise.resolve(null),
        library: createMemoryLibraryService({
          libraries: [
            {
              id: LIBRARY_ID,
              name: 'Films',
              kind: 'movies',
              path: '/media',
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
          media: [detail()],
        }),
        playback: createMemoryPlaybackService(),
        subtitles: createMemorySubtitleService(),
        segments: createMemorySegmentService(),
        progress: createMemoryWatchProgressService(),
        favourites: createMemoryFavouriteService(),
        ratings: createMemoryRatingService(),
        readImage: () => Promise.resolve({ body: new ArrayBuffer(8), contentType: 'image/jpeg' }),
      }),
      { auth, store },
    );

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}/image/poster`);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/jpeg');
    expect(response.headers.get('cache-control')).toContain('max-age=3600');
    expect(response.headers.get('cache-control')).not.toContain('immutable');
    expect(response.headers.get('etag')).toMatch(/^".+"$/);

    const again = await app.request(`${BASE}/api/media/${MEDIA_ID}/image/poster`, {
      headers: { 'if-none-match': response.headers.get('etag') ?? '' },
    });

    expect(again.status).toBe(304);
  });

  it('serves the lettering a title is written in, the same way as its poster', async () => {
    const { auth, settings, store } = createMemoryAuth();
    const app = signedInApp(
      createApp({
        auth,
        settings,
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
          media: [detail()],
        }),
        playback: createMemoryPlaybackService(),
        subtitles: createMemorySubtitleService(),
        segments: createMemorySegmentService(),
        progress: createMemoryWatchProgressService(),
        favourites: createMemoryFavouriteService(),
        ratings: createMemoryRatingService(),
        readImage: () => Promise.resolve({ body: new ArrayBuffer(8), contentType: 'image/png' }),
      }),
      { auth, store },
    );

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}/image/logo`);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/png');
  });

  it('reports no artwork rather than serving a blank image', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}/image/poster`);

    expect(response.status).toBe(404);
  });

  it('refuses to serve artwork of a kind it does not have', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}/image/something-else`);

    expect(response.status).toBe(400);
  });
});

describe('rebuilding one item’s artefacts', () => {
  it('throws away the preview and the thumbnails', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}/artefacts/rebuild`, {
      method: 'POST',
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ preview: true, trickplay: true });
  });

  it('answers 404 for an item that does not exist', async () => {
    const { app } = build([detail()]);

    const response = await app.request(
      `${BASE}/api/media/${crypto.randomUUID()}/artefacts/rebuild`,
      { method: 'POST' },
    );

    expect(response.status).toBe(404);
  });
});

describe('deleting one item', () => {
  it('deletes it, and it is gone from the library afterwards', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}`, { method: 'DELETE' });

    expect(response.status).toBe(204);
    expect((await app.request(`${BASE}/api/media/${MEDIA_ID}`)).status).toBe(404);
  });

  it('lets nobody delete who may not delete media', async () => {
    const { app, library } = build([detail()], false);
    const deleteMedia = vi.spyOn(library, 'deleteMedia');

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}`, { method: 'DELETE' });

    expect(response.status).toBe(404);
    expect(deleteMedia).not.toHaveBeenCalled();
  });

  it('answers 404 for an item that does not exist', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/media/${crypto.randomUUID()}`, {
      method: 'DELETE',
    });

    expect(response.status).toBe(404);
  });

  it.each([
    ['readOnly', 403, 'That disk is read-only to Valence.'],
    ['denied', 403, 'Valence doesn’t have permission to delete files there.'],
    ['outside', 403, 'That file isn’t inside its library, so Valence won’t delete it.'],
    ['failed', 500, 'Couldn’t delete the file.'],
  ] as const)('says why where the disk answered %s', async (kind, status, said) => {
    const { app, library } = build([detail()]);

    vi.spyOn(library, 'deleteMedia').mockResolvedValue({ kind });

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}`, { method: 'DELETE' });

    expect(response.status).toBe(status);
    expect(ErrorSchema.parse(await response.json()).error).toContain(said);
  });
});

describe('deleting a whole series', () => {
  const SERIES_ID = '5b1c8f4e-2d6a-4c3b-9e7f-1a2b3c4d5e6f';
  const SERIES = [{ id: SERIES_ID, title: 'A Sign of Affection' }];

  it('deletes every episode, and says how many files went', async () => {
    const { app } = build(
      [episodeOf(), episodeOf({ id: crypto.randomUUID(), episodeNumber: 2 })],
      true,
      SERIES,
    );

    const response = await app.request(`${BASE}/api/series/${SERIES_ID}`, { method: 'DELETE' });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ files: 2 });
    expect((await app.request(`${BASE}/api/media/${MEDIA_ID}`)).status).toBe(404);
  });

  it('lets nobody delete one who may not delete media', async () => {
    const { app, library } = build([episodeOf()], false, SERIES);
    const deleteSeries = vi.spyOn(library, 'deleteSeries');

    const response = await app.request(`${BASE}/api/series/${SERIES_ID}`, { method: 'DELETE' });

    expect(response.status).toBe(404);
    expect(deleteSeries).not.toHaveBeenCalled();
  });

  it('answers 404 for a series that does not exist', async () => {
    const { app } = build([episodeOf()], true, SERIES);

    const response = await app.request(`${BASE}/api/series/${crypto.randomUUID()}`, {
      method: 'DELETE',
    });

    expect(response.status).toBe(404);
  });

  it('says why where the disk would not give its files up', async () => {
    const { app, library } = build([episodeOf()], true, SERIES);

    vi.spyOn(library, 'deleteSeries').mockResolvedValue({ kind: 'readOnly' });

    const response = await app.request(`${BASE}/api/series/${SERIES_ID}`, { method: 'DELETE' });

    expect(response.status).toBe(403);
    expect(ErrorSchema.parse(await response.json()).error).toContain('read-only');
  });
});

describe('narrowing a library down', () => {
  it('offers only what belongs to a series when shows are asked for', async () => {
    const { app } = build([detail(), episodeOf()]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items?kind=shows`);
    const body = z.object({ items: z.array(MediaSummarySchema) }).parse(await response.json());

    expect(body.items.map((one) => one.title)).toEqual(['Yuki’s World']);
  });

  it('offers only what stands on its own when films are asked for', async () => {
    const { app } = build([detail(), episodeOf()]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items?kind=films`);
    const body = z.object({ items: z.array(MediaSummarySchema) }).parse(await response.json());

    expect(body.items.map((one) => one.title)).toEqual(['Arrival']);
  });

  it('offers only what carries the genre asked for', async () => {
    const { app } = build([
      detail({
        metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false, genres: ['Drama'] },
      }),
      detail({
        id: '11111111-1111-4111-8111-111111111111',
        title: 'Heat',
        metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false, genres: ['Crime'] },
      }),
    ]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items?genre=Crime`);
    const body = z.object({ items: z.array(MediaSummarySchema) }).parse(await response.json());

    expect(body.items.map((one) => one.title)).toEqual(['Heat']);
  });

  it('offers nothing for a genre nothing carries', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items?genre=Western`);
    const body = z.object({ items: z.array(MediaSummarySchema) }).parse(await response.json());

    expect(body.items).toEqual([]);
  });
});

describe('choosing the artwork a title is drawn with', () => {
  it('says the catalogue could not be asked, rather than offering nothing', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}/artwork`);

    expect(response.status).toBe(503);
  });

  it('has no artwork to offer for an item that is not there', async () => {
    const { app } = build([]);

    const response = await app.request(
      `${BASE}/api/media/11111111-1111-4111-8111-111111111111/artwork`,
    );

    expect(response.status).toBe(404);
  });

  it('asks for a picture to choose', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}/artwork/poster`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ url: '' }),
    });

    expect(response.status).toBe(400);
  });

  it('only chooses a kind of picture there is', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}/artwork/banner`, {
      method: 'DELETE',
    });

    expect(response.status).toBe(400);
  });

  it('has nothing to choose for an item that is not there', async () => {
    const { app } = build([]);

    const response = await app.request(
      `${BASE}/api/media/11111111-1111-4111-8111-111111111111/artwork/logo`,
      {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://image.tmdb.org/t/p/original/a.png' }),
      },
    );

    expect(response.status).toBe(404);
  });
});

describe('saying what something actually is', () => {
  it('takes a catalogue id and says how many files it reached', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}/match`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reference: '329', kind: 'movie' }),
    });

    expect(response.status).toBe(200);
  });

  it('reads the kind out of a catalogue address, so pasting a link is enough', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}/match`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reference: 'https://www.themoviedb.org/movie/329-arrival' }),
    });

    expect(response.status).toBe(200);
  });

  it('refuses something that is not a catalogue reference at all', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}/match`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reference: 'the one with the aliens' }),
    });

    expect(response.status).toBe(400);
  });

  it('asks which kind a bare number is, since the same number is both', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}/match`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reference: '329' }),
    });

    expect(response.status).toBe(400);
  });

  it('has nothing to correct about an item that is not there', async () => {
    const { app } = build([]);

    const response = await app.request(
      `${BASE}/api/media/11111111-1111-4111-8111-111111111111/match`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ reference: '329', kind: 'movie' }),
      },
    );

    expect(response.status).toBe(404);
  });

  it('forgets a correction, so the next scan reads the file as it finds it', async () => {
    const { app } = build([detail()]);

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}/match`, {
      method: 'DELETE',
    });

    expect(response.status).toBe(200);
  });

  it('has nothing to forget about an item that is not there', async () => {
    const { app } = build([]);

    const response = await app.request(
      `${BASE}/api/media/11111111-1111-4111-8111-111111111111/match`,
      { method: 'DELETE' },
    );

    expect(response.status).toBe(404);
  });
});

describe('choosing where the hover preview is cut from', () => {
  const chooseMoment = (
    app: ReturnType<typeof build>['app'],
    body: { atSeconds: number; durationSeconds?: number | null },
    mediaId = MEDIA_ID,
  ) =>
    app.request(`${BASE}/api/media/${mediaId}/preview-moment`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

  it('takes a moment and a clip length, and answers with what is now in force', async () => {
    const { app } = build([detail()]);

    const response = await chooseMoment(app, { atSeconds: 90, durationSeconds: 12 });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ atSeconds: 90, durationSeconds: 12 });
  });

  it('leaves the clip length to the media service where only the moment was given', async () => {
    const { app } = build([detail()]);

    const response = await chooseMoment(app, { atSeconds: 90 });

    expect(await response.json()).toEqual({ atSeconds: 90, durationSeconds: null });
  });

  it('shows the chosen moment on the item from then on', async () => {
    const { app } = build([detail()]);

    await chooseMoment(app, { atSeconds: 90, durationSeconds: 12 });

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}`);

    expect(await response.json()).toMatchObject({
      previewMoment: { atSeconds: 90, durationSeconds: 12 },
    });
  });

  it('refuses a moment past the end of the file', async () => {
    const { app } = build([detail({ durationSeconds: 7200 })]);

    const response = await chooseMoment(app, { atSeconds: 7200 });

    expect(response.status).toBe(400);
  });

  it('has nowhere to cut from for an item that is not there', async () => {
    const { app } = build([]);

    const response = await chooseMoment(
      app,
      { atSeconds: 90 },
      '11111111-1111-4111-8111-111111111111',
    );

    expect(response.status).toBe(404);
  });

  it('goes back to the automatic moment, and says whether there was one to forget', async () => {
    const { app } = build([detail()]);

    await chooseMoment(app, { atSeconds: 90 });

    const first = await app.request(`${BASE}/api/media/${MEDIA_ID}/preview-moment`, {
      method: 'DELETE',
    });
    const second = await app.request(`${BASE}/api/media/${MEDIA_ID}/preview-moment`, {
      method: 'DELETE',
    });

    expect(await first.json()).toEqual({ cleared: true });
    expect(await second.json()).toEqual({ cleared: false });
  });

  it('has nothing to go back to for an item that is not there', async () => {
    const { app } = build([]);

    const response = await app.request(
      `${BASE}/api/media/11111111-1111-4111-8111-111111111111/preview-moment`,
      { method: 'DELETE' },
    );

    expect(response.status).toBe(404);
  });

  it('is for somebody allowed to correct media, not for every viewer', async () => {
    const { app } = build([detail()], false);

    const response = await chooseMoment(app, { atSeconds: 90 });

    expect(response.status).toBe(404);
  });
});

describe('asking for work against a library that is not there', () => {
  const MISSING = '22222222-2222-4222-8222-222222222222';

  const asks: [string, string][] = [
    ['POST', `/api/libraries/${MISSING}/reset`],
    ['POST', `/api/libraries/${MISSING}/regenerate-previews`],
  ];

  for (const [method, path] of asks) {
    it(`answers ${method} ${path} with nothing to work on`, async () => {
      const { app } = build([detail()]);

      const response = await app.request(`${BASE}${path}`, { method });

      expect(response.status).toBe(404);
    });
  }

  it('reaches every episode of a series when one of them is corrected', async () => {
    const { app } = build([
      episodeOf({ id: MEDIA_ID }),
      episodeOf({ id: '33333333-3333-4333-8333-333333333333', episodeNumber: 2 }),
    ]);

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}/match`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reference: '5', kind: 'tv' }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ corrected: 2 });
  });

  it('reaches only the film itself when a film is corrected', async () => {
    const { app } = build([detail(), detail({ id: '33333333-3333-4333-8333-333333333333' })]);

    const response = await app.request(`${BASE}/api/media/${MEDIA_ID}/match`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reference: '329', kind: 'movie' }),
    });

    expect(await response.json()).toMatchObject({ corrected: 1 });
  });
});

describe('what is coming up', () => {
  const NEXT = { seasonNumber: 2, episodeNumber: 4, title: 'Four', airDate: '2999-01-01' };

  const SHOW = {
    id: 'ted-lasso',
    libraryId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    title: 'Ted Lasso',
    seasonCount: 3,
    episodeCount: 30,
    latestAddedAt: '2026-09-01T00:00:00.000Z',
    coverMediaId: '9c858901-8a57-4791-81fe-4c455b099bc9',
    seriesId: null,
  };

  const appOf = (comingUp: () => Promise<{ show: typeof SHOW; episode: typeof NEXT }[]>) => {
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();
    const library = createMemoryLibraryService();

    return signedInApp(
      createApp({
        auth,
        settings,
        permissions,
        countUsers: () => Promise.resolve(1),
        promoteToAdmin: () => Promise.resolve(null),
        library: { ...library, comingUp },
        subtitles: createMemorySubtitleService(),
        segments: createMemorySegmentService(),
        progress: createMemoryWatchProgressService(),
        favourites: createMemoryFavouriteService(),
        ratings: createMemoryRatingService(),
        playback: createMemoryPlaybackService(),
      }),
      { auth, store, permissions, isAdministrator: false },
    );
  };

  it('lists the programmes with an episode still to air, with the episode', async () => {
    const app = appOf(() => Promise.resolve([{ show: SHOW, episode: NEXT }]));

    const response = await app.request(`${BASE}/api/coming-up`);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      shows: [
        { show: { title: 'Ted Lasso' }, episode: { episodeNumber: 4, airDate: '2999-01-01' } },
      ],
    });
  });

  it('lists nothing where nothing is coming', async () => {
    const app = appOf(() => Promise.resolve([]));

    expect(await (await app.request(`${BASE}/api/coming-up`)).json()).toEqual({ shows: [] });
  });
});

describe('what comes next in each programme', () => {
  const EPISODE = {
    id: '6f1d2c3b-4a59-4e8f-9d7c-1b2a3c4d5e6f',
    libraryId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    title: 'Three',
    year: 2026,
    durationSeconds: 1500,
    width: 1920,
    height: 1080,
    videoCodec: 'h264',
    videoRange: 'SDR',
    addedAt: '2026-09-01T00:00:00.000Z',
    hasPoster: false,
    hasBackdrop: false,
    hasLogo: false,
    seriesId: '7a6b5c4d-3e2f-4a1b-8c9d-0e1f2a3b4c5d',
    seriesTitle: 'A Show',
    seasonNumber: 1,
    episodeNumber: 3,
  };

  const appOf = (
    upNext: () => Promise<{ episode: typeof EPISODE; lastWatchedAt: string }[]>,
    isSignedIn = true,
  ) => {
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();
    const library = createMemoryLibraryService();
    const app = createApp({
      auth,
      settings,
      permissions,
      countUsers: () => Promise.resolve(1),
      promoteToAdmin: () => Promise.resolve(null),
      library: { ...library, upNext },
      subtitles: createMemorySubtitleService(),
      segments: createMemorySegmentService(),
      progress: createMemoryWatchProgressService(),
      favourites: createMemoryFavouriteService(),
      ratings: createMemoryRatingService(),
      playback: createMemoryPlaybackService(),
    });

    return isSignedIn
      ? signedInApp(app, { auth, store, permissions, isAdministrator: false })
      : app;
  };

  it('lists the next episode of each, with when the one before it was watched', async () => {
    const app = appOf(() =>
      Promise.resolve([{ episode: EPISODE, lastWatchedAt: '2026-10-02T00:00:00.000Z' }]),
    );

    const response = await app.request(`${BASE}/api/up-next`);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      episodes: [
        {
          episode: { id: EPISODE.id, episodeNumber: 3 },
          lastWatchedAt: '2026-10-02T00:00:00.000Z',
        },
      ],
    });
  });

  it('tells somebody not signed in nothing', async () => {
    const app = appOf(() => Promise.resolve([]), false);

    expect((await app.request(`${BASE}/api/up-next`)).status).toBe(401);
  });
});

describe('adding a library', () => {
  it('refuses a path that is not a readable directory', async () => {
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();
    const library = createMemoryLibraryService();

    const app = signedInApp(
      createApp({
        auth,
        settings,
        permissions,
        countUsers: () => Promise.resolve(1),
        promoteToAdmin: () => Promise.resolve(null),
        library: { ...library, create: () => Promise.resolve(null) },
        subtitles: createMemorySubtitleService(),
        segments: createMemorySegmentService(),
        progress: createMemoryWatchProgressService(),
        favourites: createMemoryFavouriteService(),
        ratings: createMemoryRatingService(),
        playback: createMemoryPlaybackService(),
      }),
      { auth, store, permissions, isAdministrator: true },
    );

    const response = await app.request(`${BASE}/api/libraries`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Films', kind: 'movies', path: '/nowhere' }),
    });

    expect(response.status).toBe(400);
  });

  it('adds one for a path that is there', async () => {
    const { app } = build([]);

    const response = await app.request(`${BASE}/api/libraries`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Shows', kind: 'shows', path: '/media/shows' }),
    });

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ name: 'Shows', filesAtOnce: null });
  });

  it('keeps what an admin called the type of library, such as anime or manga', async () => {
    const { app } = build([]);

    const response = await app.request(`${BASE}/api/libraries`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Anime',
        kind: 'shows',
        flavour: 'Anime',
        path: '/media/anime',
      }),
    });

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ kind: 'shows', flavour: 'Anime' });
  });

  it('leaves a library with no type of its own as the kind it is', async () => {
    const { app } = build([]);

    const response = await app.request(`${BASE}/api/libraries`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Shows', kind: 'shows', path: '/media/shows' }),
    });

    expect(await response.json()).toMatchObject({ flavour: null });
  });

  it('refuses a type that is empty or too long to be a name', async () => {
    const { app } = build([]);

    const send = (flavour: string) =>
      app.request(`${BASE}/api/libraries`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'Shows', kind: 'shows', flavour, path: '/media/shows' }),
      });

    expect((await send('   ')).status).toBe(400);
    expect((await send('x'.repeat(41))).status).toBe(400);
  });

  it('reports an item with no year rather than leaving the field out', async () => {
    const { app } = build([detail({ year: null })]);

    const response = await app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items`);
    const body = z.object({ items: z.array(MediaSummarySchema) }).parse(await response.json());

    expect(body.items[0]?.year).toBeNull();
  });
});

describe('an extra hanging off something else', () => {
  const EXTRA_ID = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';

  const withAnExtra = () =>
    build([
      detail(),
      detail({
        id: EXTRA_ID,
        title: 'Making Of',
        parentId: MEDIA_ID,
        extraKind: 'behindTheScenes',
      }),
    ]);

  it('is not one of the things a library holds', async () => {
    const response = await withAnExtra().app.request(`${BASE}/api/libraries/${LIBRARY_ID}/items`);
    const body = z
      .object({ items: z.array(MediaSummarySchema), total: z.number() })
      .parse(await response.json());

    expect(body.items.map((item) => item.title)).toEqual(['Arrival']);
    expect(body.total).toBe(1);
  });

  it('is offered on the thing it belongs to', async () => {
    const response = await withAnExtra().app.request(`${BASE}/api/media/${MEDIA_ID}`);
    const body = z
      .object({ extras: z.array(MediaSummarySchema).optional() })
      .parse(await response.json());

    expect(body.extras?.map((extra) => extra.title)).toEqual(['Making Of']);
    expect(body.extras?.[0]?.extraKind).toBe('behindTheScenes');
  });

  it('can still be played, since it is a real thing on disk', async () => {
    const response = await withAnExtra().app.request(`${BASE}/api/media/${EXTRA_ID}`);

    expect(response.status).toBe(200);
  });

  it('offers nothing of its own, being what hangs off something rather than a thing hung off', async () => {
    const response = await withAnExtra().app.request(`${BASE}/api/media/${EXTRA_ID}`);
    const body = z
      .object({ extras: z.array(MediaSummarySchema).optional() })
      .parse(await response.json());

    expect(body.extras ?? []).toEqual([]);
  });
});
