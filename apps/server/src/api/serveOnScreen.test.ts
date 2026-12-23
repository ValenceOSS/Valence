import { describe, expect, it, vi } from 'vitest';
import { createApp } from '@ValenceServer/App';
import { createMemoryAuth } from '@ValenceServer/auth/createMemoryAuth';
import { signedInApp } from '@ValenceServer/auth/signUpForTest';
import { createMemoryPermissionService } from '@ValenceServer/auth/createMemoryPermissionService';
import { createMemoryLibraryService } from '@ValenceServer/library/createMemoryLibraryService';
import { createMemoryWatchProgressService } from '@ValenceServer/progress/createMemoryWatchProgressService';
import { createMemoryFavouriteService } from '@ValenceServer/favourites/createMemoryFavouriteService';
import { createMemoryRatingService } from '@ValenceServer/ratings/createMemoryRatingService';
import { createMemorySegmentService } from '@ValenceServer/segments/createMemorySegmentService';
import { createMemorySubtitleService } from '@ValenceServer/subtitles/createMemorySubtitleService';
import { createMemoryPlaybackService } from '@ValenceServer/playback/createMemoryPlaybackService';
import type { MediaDetail } from '@ValenceContracts/schemas/Library';
import type { OnScreenService } from '@ValenceServer/onScreen/createOnScreenService';

const BASE = 'http://localhost:8420';

const MEDIA_ID = '9c858901-8a57-4791-81fe-4c455b099bc9';

const FILM: MediaDetail = {
  id: MEDIA_ID,
  libraryId: '2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f',
  title: 'One',
  year: 2026,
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

const FOUND = {
  people: [
    {
      personId: 1,
      name: 'Mara Quill',
      role: 'The Keeper',
      imageUrl: null,
      appearances: [{ startSeconds: 1, endSeconds: 2 }],
    },
  ],
  songs: [],
};

/**
 * Builds the app around what is found on screen.
 *
 * @param read - What the service answers with.
 * @param options - Whether the item is in the library, and whether anybody is signed in.
 * @returns The app.
 */
const appOf = (
  read: OnScreenService['read'],
  { isInTheLibrary = true, isSignedIn = true } = {},
) => {
  const { auth, settings, store } = createMemoryAuth();
  const permissions = createMemoryPermissionService();
  const app = createApp({
    auth,
    settings,
    permissions,
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    library: createMemoryLibraryService({
      libraries: [],
      media: isInTheLibrary ? [FILM] : [],
    }),
    subtitles: createMemorySubtitleService(),
    segments: createMemorySegmentService(),
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
    playback: createMemoryPlaybackService(),
    onScreen: { read },
  });

  return isSignedIn ? signedInApp(app, { auth, store, permissions, isAdministrator: false }) : app;
};

const ADDRESS = `${BASE}/api/media/${MEDIA_ID}/on-screen`;

describe('GET /api/media/{mediaId}/on-screen', () => {
  it('says who was found, for whoever is asking', async () => {
    const read = vi.fn(() => Promise.resolve(FOUND));
    const response = await appOf(read).request(ADDRESS);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(FOUND);
    expect(read).toHaveBeenCalledWith(expect.objectContaining({ kind: 'account' }), MEDIA_ID);
  });

  it('refuses an item that is not in the library', async () => {
    const read = vi.fn(() => Promise.resolve(FOUND));
    const response = await appOf(read, { isInTheLibrary: false }).request(ADDRESS);

    expect(response.status).toBe(404);
    expect(read).not.toHaveBeenCalled();
  });

  it('tells somebody not signed in nothing', async () => {
    const response = await appOf(() => Promise.resolve(FOUND), { isSignedIn: false }).request(
      ADDRESS,
    );

    expect(response.status).toBe(401);
  });
});
