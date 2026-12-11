import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createApp } from '@ValenceServer/App';
import { signUpForTest } from '@ValenceServer/auth/signUpForTest';
import { createMemoryAuth } from '@ValenceServer/auth/createMemoryAuth';
import { createMemoryLibraryService } from '@ValenceServer/library/createMemoryLibraryService';
import { createMemoryPlaybackService } from '@ValenceServer/playback/createMemoryPlaybackService';
import { createMemorySegmentService } from '@ValenceServer/segments/createMemorySegmentService';
import { createMemorySubtitleService } from '@ValenceServer/subtitles/createMemorySubtitleService';
import { createMemoryProfileService } from '@ValenceServer/profiles/createMemoryProfileService';
import { createMemoryWatchProgressService } from '@ValenceServer/progress/createMemoryWatchProgressService';
import { createMemoryFavouriteService } from '@ValenceServer/favourites/createMemoryFavouriteService';
import { createMemoryRatingService } from '@ValenceServer/ratings/createMemoryRatingService';
import { PersonCreditsSchema, PersonSchema } from '@ValenceContracts/schemas/Person';
import type { MediaDetail } from '@ValenceContracts/schemas/Library';

const BASE = 'http://localhost:8420';
const LIBRARY_ID = '2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f';
const AMY = 1245;
const FILM_ID = '9c858901-8a57-4791-81fe-4c455b099bc9';
const OTHER_ID = '5d3e2c1b-0a9f-4e8d-9c7b-6a5f4e3d2c1b';
const EPISODE_ID = '7b2c1d0e-3f4a-4b5c-8d6e-9f0a1b2c3d4e';

const CREDENTIALS = {
  name: 'Marques',
  email: 'marques@valence.local',
  password: 'a-long-enough-password',
};

const held = (over: Partial<MediaDetail> = {}, cast: MediaDetail['metadata']['cast'] = []) =>
  ({
    id: FILM_ID,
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
    metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false, cast },
    ...over,
  }) satisfies MediaDetail;

const build = (media: MediaDetail[] = []) => {
  const { auth, settings } = createMemoryAuth();

  const app = createApp({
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
      people: {
        [AMY]: {
          id: AMY,
          name: 'Amy Adams',
          portraitUrl: '/portrait.jpg',
          biography: 'An actor.',
          bornOn: '1974-08-20',
          bornIn: 'Vicenza, Italy',
        },
      },
    }),
    playback: createMemoryPlaybackService(),
    segments: createMemorySegmentService(),
    subtitles: createMemorySubtitleService({}),
    profiles: createMemoryProfileService(),
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
  });

  return { app, auth };
};

describe('people over HTTP', () => {
  it('tells somebody who is not signed in nothing about anybody', async () => {
    const { app } = build();

    expect((await app.request(`${BASE}/api/people/${AMY.toString()}`)).status).toBe(401);
    expect((await app.request(`${BASE}/api/people/${AMY.toString()}/credits`)).status).toBe(401);
  });

  it('says who somebody is', async () => {
    const { app, auth } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    const response = await app.request(`${BASE}/api/people/${AMY.toString()}`, {
      headers: { cookie, origin: BASE },
    });

    expect(PersonSchema.parse(await response.json()).name).toBe('Amy Adams');
  });

  it('says nothing doing for somebody the catalogue has never heard of', async () => {
    const { app, auth } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    const response = await app.request(`${BASE}/api/people/999999`, {
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(404);
  });

  it('refuses an identifier that is not one', async () => {
    const { app, auth } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    const response = await app.request(`${BASE}/api/people/nobody`, {
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(400);
  });

  it('finds the films they are in', async () => {
    const { app, auth } = build([
      held({}, [{ personId: AMY, name: 'Amy Adams', role: 'Louise', imageUrl: null }]),
    ]);
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    const response = await app.request(`${BASE}/api/people/${AMY.toString()}/credits`, {
      headers: { cookie, origin: BASE },
    });

    const found = PersonCreditsSchema.parse(await response.json());

    expect(found.films).toHaveLength(1);
    expect(found.films[0]?.title).toBe('Arrival');
  });

  it('finds nothing for somebody this server holds nothing of', async () => {
    const { app, auth } = build([held({}, [])]);
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    const response = await app.request(`${BASE}/api/people/${AMY.toString()}/credits`, {
      headers: { cookie, origin: BASE },
    });

    expect(PersonCreditsSchema.parse(await response.json())).toEqual({
      films: [],
      shows: [],
      episodes: [],
    });
  });

  it('never names an item this server does not hold', async () => {
    const { app, auth } = build([
      held({ id: FILM_ID }, [{ personId: AMY, name: 'Amy Adams', role: 'Louise', imageUrl: null }]),
      held({ id: OTHER_ID, title: 'Nocturnal Animals' }, [
        { personId: 999, name: 'Somebody Else', role: 'Susan', imageUrl: null },
      ]),
    ]);
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    const response = await app.request(`${BASE}/api/people/${AMY.toString()}/credits`, {
      headers: { cookie, origin: BASE },
    });

    const found = PersonCreditsSchema.parse(await response.json());

    expect(found.films.map((film) => film.title)).toEqual(['Arrival']);
  });

  it('does not match somebody by name when the identifier differs', async () => {
    const { app, auth } = build([
      held({}, [{ personId: 999, name: 'Amy Adams', role: 'Louise', imageUrl: null }]),
    ]);
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    const response = await app.request(`${BASE}/api/people/${AMY.toString()}/credits`, {
      headers: { cookie, origin: BASE },
    });

    expect(PersonCreditsSchema.parse(await response.json()).films).toHaveLength(0);
  });

  it('leaves out a cast member scanned before identifiers were kept', async () => {
    const { app, auth } = build([
      held({}, [{ personId: null, name: 'Amy Adams', role: 'Louise', imageUrl: null }]),
    ]);
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    const response = await app.request(`${BASE}/api/people/${AMY.toString()}/credits`, {
      headers: { cookie, origin: BASE },
    });

    expect(PersonCreditsSchema.parse(await response.json()).films).toHaveLength(0);
  });

  it('counts an episode as both an episode and its programme', async () => {
    const { app, auth } = build([
      held(
        {
          id: EPISODE_ID,
          title: 'System',
          metadata: {
            hasPoster: false,
            hasBackdrop: false,
            hasLogo: false,
            seriesTitle: 'The Bear',
            seasonNumber: 1,
            episodeNumber: 1,
            cast: [{ personId: AMY, name: 'Amy Adams', role: 'Herself', imageUrl: null }],
          },
        },
        [],
      ),
    ]);
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    const response = await app.request(`${BASE}/api/people/${AMY.toString()}/credits`, {
      headers: { cookie, origin: BASE },
    });

    const found = PersonCreditsSchema.parse(await response.json());

    expect(found.episodes).toHaveLength(1);
    expect(found.shows).toHaveLength(1);
    expect(found.films).toHaveLength(0);
  });

  describe('finding them by name', () => {
    const PeopleSchema = z.object({
      people: z.array(
        z.object({
          personId: z.number(),
          name: z.string(),
          imageUrl: z.string().nullable(),
          titleCount: z.number(),
        }),
      ),
    });

    const twoFilms = () =>
      build([
        held({}, [
          { personId: AMY, name: 'Amy Adams', role: 'Louise', imageUrl: '/amy.jpg' },
          { personId: 7, name: 'Jeremy Renner', role: 'Ian', imageUrl: null },
        ]),
        held({ id: OTHER_ID, title: 'Nocturnal Animals' }, [
          { personId: AMY, name: 'Amy Adams', role: 'Susan', imageUrl: '/amy.jpg' },
          { personId: null, name: 'Amy Nobody', role: 'Extra', imageUrl: null },
        ]),
      ]);

    it('lists the people whose names match, and how many titles of theirs are here', async () => {
      const { app, auth } = twoFilms();
      const cookie = await signUpForTest(app, auth, CREDENTIALS);

      const response = await app.request(`${BASE}/api/people?search=amy`, {
        headers: { cookie, origin: BASE },
      });

      expect(PeopleSchema.parse(await response.json()).people).toEqual([
        { personId: AMY, name: 'Amy Adams', imageUrl: '/amy.jpg', titleCount: 2 },
      ]);
    });

    it('finds nobody for a name nobody here has', async () => {
      const { app, auth } = twoFilms();
      const cookie = await signUpForTest(app, auth, CREDENTIALS);

      const response = await app.request(`${BASE}/api/people?search=keanu`, {
        headers: { cookie, origin: BASE },
      });

      expect(PeopleSchema.parse(await response.json()).people).toEqual([]);
    });

    it('tells somebody who is not signed in nothing', async () => {
      expect((await twoFilms().app.request(`${BASE}/api/people?search=amy`)).status).toBe(401);
    });
  });
});
