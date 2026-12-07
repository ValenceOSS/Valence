import { describe, expect, it, vi } from 'vitest';
import { createApp } from '@ValenceServer/App';
import { signUpForTest } from '@ValenceServer/auth/signUpForTest';
import { createMemoryAuth } from '@ValenceServer/auth/createMemoryAuth';
import { createMemoryLibraryService } from '@ValenceServer/library/createMemoryLibraryService';
import { createMemoryPlaybackService } from '@ValenceServer/playback/createMemoryPlaybackService';
import { createMemoryPermissionService } from '@ValenceServer/auth/createMemoryPermissionService';
import { createMemoryProfileService } from '@ValenceServer/profiles/createMemoryProfileService';
import { createMemorySegmentService } from '@ValenceServer/segments/createMemorySegmentService';
import { createMemorySubtitleService } from '@ValenceServer/subtitles/createMemorySubtitleService';
import { createMemoryWatchProgressService } from '@ValenceServer/progress/createMemoryWatchProgressService';
import { createMemoryFavouriteService } from '@ValenceServer/favourites/createMemoryFavouriteService';
import { createMemoryRatingService } from '@ValenceServer/ratings/createMemoryRatingService';
import { BookAboutSchema } from '@ValenceContracts/schemas/BookAbout';
import type { BookAboutFound } from '@ValenceServer/books/about/BookAboutFound';

const BASE = 'http://localhost:8420';

const FOUND: BookAboutFound = {
  source: 'audible',
  openLibraryId: null,
  overview: 'A long way.',
  subjects: [],
  firstPublished: null,
  pages: null,
  publishers: ['Big House'],
  languages: [],
  editions: null,
  rating: { average: 4.5, count: 10 },
  readers: null,
  author: null,
  byAuthor: [
    {
      kind: 'book',
      id: 'asin:B2',
      title: 'Another Road',
      subtitle: 'Ada Writer',
      year: 2021,
      overview: null,
      posterUrl: null,
    },
  ],
  alike: [],
};

/**
 * The app, with requesting off and book details that know one book.
 *
 * @returns The app, its auth and the details spy.
 */
const build = () => {
  const { auth, settings } = createMemoryAuth();
  const bookDetails = vi.fn(() => Promise.resolve(FOUND));
  const app = createApp({
    auth,
    settings,
    permissions: createMemoryPermissionService(),
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    library: createMemoryLibraryService(),
    playback: createMemoryPlaybackService(),
    segments: createMemorySegmentService(),
    subtitles: createMemorySubtitleService({}),
    profiles: createMemoryProfileService(),
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
    bookDetails,
  });

  return { app, auth, bookDetails };
};

describe('book details', () => {
  it('says what is known of a book to anybody signed in, with requesting off, each row standing', async () => {
    const { app, auth, bookDetails } = build();
    const cookie = await signUpForTest(app, auth, {
      name: 'Dan',
      email: 'dan@valence.local',
      password: 'a-long-password',
    });
    const answer = await app.request(
      `${BASE}/api/book-details?title=Long%20Way%20Home&author=Ada%20Writer&heard=true`,
      { headers: { cookie } },
    );
    const read = BookAboutSchema.parse(await answer.json());

    expect(answer.status).toBe(200);
    expect(read.source).toBe('audible');
    expect(read.byAuthor[0]?.standing.status).toBe('askable');
    expect(bookDetails).toHaveBeenCalledWith({
      title: 'Long Way Home',
      author: 'Ada Writer',
      asin: null,
      isHeard: true,
    });
  });

  it('asks that a book be named, and somebody be signed in', async () => {
    const { app, auth } = build();

    expect((await app.request(`${BASE}/api/book-details?title=x`)).status).toBe(401);

    const cookie = await signUpForTest(app, auth, {
      name: 'Dan',
      email: 'dan@valence.local',
      password: 'a-long-password',
    });

    expect((await app.request(`${BASE}/api/book-details`, { headers: { cookie } })).status).toBe(
      400,
    );
  });
});
