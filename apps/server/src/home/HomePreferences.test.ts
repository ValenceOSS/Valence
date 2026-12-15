import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '@ValenceServer/App';
import { signUpForTest } from '@ValenceServer/auth/signUpForTest';
import { createMemoryAuth } from '@ValenceServer/auth/createMemoryAuth';
import { createMemoryLibraryService } from '@ValenceServer/library/createMemoryLibraryService';
import { createMemoryPlaybackService } from '@ValenceServer/playback/createMemoryPlaybackService';
import { createMemoryProfileService } from '@ValenceServer/profiles/createMemoryProfileService';
import { createMemorySegmentService } from '@ValenceServer/segments/createMemorySegmentService';
import { createMemorySubtitleService } from '@ValenceServer/subtitles/createMemorySubtitleService';
import { createMemoryWatchProgressService } from '@ValenceServer/progress/createMemoryWatchProgressService';
import { createMemoryFavouriteService } from '@ValenceServer/favourites/createMemoryFavouriteService';
import { createMemoryRatingService } from '@ValenceServer/ratings/createMemoryRatingService';
import { HomePreferencesSchema } from '@ValenceContracts/schemas/HomePreferences';
import { HomeShelvesSchema } from '@ValenceContracts/schemas/HomeShelves';
import { MediaSummarySchema } from '@ValenceContracts/schemas/Library';
import { z } from 'zod';
import { createMemoryHomePreferences } from './createMemoryHomePreferences';
import type { Library, MediaDetail } from '@ValenceContracts/schemas/Library';

const BASE = 'http://localhost:8420';

const FILMS = '2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f';
const ANIME = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

const shelf = (id: string, name: string, kind: Library['kind']): Library => ({
  id,
  name,
  kind,
  path: `/media/${name.toLowerCase()}`,
  itemCount: 0,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: 'ask',
  coverShape: 'square',
});

const film = (libraryId: string, title: string, genres: string[]): MediaDetail => ({
  id: randomUUID(),
  libraryId,
  title,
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
  audioStreams: [{ index: 1, codec: 'eac3', channels: 6, isDefault: true, isAtmos: false }],
  subtitleStreams: [],
  addedAt: '2026-08-10T00:00:00.000Z',
  metadata: {
    hasPoster: true,
    hasBackdrop: true,
    hasLogo: false,
    genres,
  },
});

const Items = z.object({ items: z.array(MediaSummarySchema), total: z.number() });

const DRAMAS = ['One', 'Two', 'Three', 'Four', 'Five'].map((title) =>
  film(FILMS, `Drama ${title}`, ['Drama']),
);

const CARTOONS = ['One', 'Two', 'Three', 'Four', 'Five'].map((title) =>
  film(FILMS, `Cartoon ${title}`, ['Animation']),
);

const SERIES = film(ANIME, 'Anime', ['Action']);

const build = () => {
  const profiles = createMemoryProfileService();
  const { auth, settings, store } = createMemoryAuth();
  const homePreferences = createMemoryHomePreferences();

  const library = createMemoryLibraryService({
    libraries: [shelf(FILMS, 'Films', 'movies'), shelf(ANIME, 'Anime', 'anime')],
    media: [...DRAMAS, ...CARTOONS, SERIES],
    series: [],
    hidden: [],
    blocked: [],
  });

  const app = createApp({
    auth,
    settings,
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    library,
    homePreferences,
    playback: createMemoryPlaybackService(),
    segments: createMemorySegmentService(),
    subtitles: createMemorySubtitleService({}),
    profiles,
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
  });

  return { app, auth, profiles, store };
};

const watching = async (context: ReturnType<typeof build>) => {
  const cookie = await signUpForTest(context.app, context.auth, {
    name: 'Dan',
    email: 'dan@valence.local',
    password: 'a-long-password',
  });
  const accountId = context.store.user[0]?.id ?? '';

  await context.profiles.ensureDefault(accountId, 'Dan');

  return {
    ask: (path: string) =>
      context.app.request(`${BASE}${path}`, { headers: { cookie, origin: BASE } }),
    change: (body: object) =>
      context.app.request(`${BASE}/api/home-preferences`, {
        method: 'PATCH',
        headers: { cookie, origin: BASE, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
  };
};

const titlesOf = async (answer: Response): Promise<string[]> =>
  Items.parse(await answer.json())
    .items.map((item) => item.title)
    .sort();

let context: ReturnType<typeof build>;

beforeEach(() => {
  context = build();
});

describe('what a profile keeps off its home page', () => {
  it('starts with nothing kept off', async () => {
    const me = await watching(context);
    const answer = await me.ask('/api/home-preferences');

    expect(answer.status).toBe(200);
    expect(HomePreferencesSchema.parse(await answer.json())).toEqual({
      leftOutLibraryIds: [],
      leftOutGenres: [],
      leftOutSections: [],
    });
  });

  it('keeps a change to one list without touching the other', async () => {
    const me = await watching(context);

    await me.change({ leftOutLibraryIds: [ANIME] });
    const answer = await me.change({ leftOutGenres: ['Animation'] });

    expect(HomePreferencesSchema.parse(await answer.json())).toEqual({
      leftOutLibraryIds: [ANIME],
      leftOutGenres: ['Animation'],
      leftOutSections: [],
    });
  });

  it('keeps music or audiobooks off, and refuses a section it does not know', async () => {
    const me = await watching(context);
    const answer = await me.change({ leftOutSections: ['music'] });

    expect(HomePreferencesSchema.parse(await answer.json()).leftOutSections).toEqual(['music']);

    const refused = await me.change({ leftOutSections: ['podcasts'] });

    expect(refused.status).toBe(400);
  });

  it('refuses somebody who is not signed in', async () => {
    expect((await context.app.request(`${BASE}/api/home-preferences`)).status).toBe(401);
  });

  it('leaves the library and genre out of titles asked for the home page', async () => {
    const me = await watching(context);

    await me.change({ leftOutLibraryIds: [ANIME], leftOutGenres: ['Animation'] });

    expect(
      await titlesOf(await me.ask(`/api/library-items?libraryIds=${FILMS},${ANIME}&home=yes`)),
    ).toEqual(DRAMAS.map((one) => one.title).sort());
  });

  it('still lists everything when the titles are not for the home page', async () => {
    const me = await watching(context);

    await me.change({ leftOutLibraryIds: [ANIME], leftOutGenres: ['Animation'] });

    expect(
      await titlesOf(await me.ask(`/api/library-items?libraryIds=${FILMS},${ANIME}`)),
    ).toHaveLength(11);
  });

  it('draws no home shelf for a genre left off', async () => {
    const me = await watching(context);

    await me.change({ leftOutGenres: ['Animation'] });

    const answer = await me.ask(`/api/home-shelves?libraryIds=${FILMS},${ANIME}&count=5`);
    const shelves = HomeShelvesSchema.parse(await answer.json()).shelves;

    expect(shelves.some((one) => one.genre === 'Animation')).toBe(false);
    expect(shelves.some((one) => one.genre === 'Drama')).toBe(true);
  });
});
