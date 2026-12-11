import { MusicRecentlyPlayedItemSchema } from '@ValenceContracts/schemas/MusicRecentlyPlayed';
import type { MusicRecentlyPlayedItem } from '@ValenceContracts/schemas/MusicRecentlyPlayed';

/**
 * One of each place music can have been played from lately — an album, an artist, a playlist, a
 * mix and liked songs — in that order, for a test to show.
 *
 * @returns The places.
 */
const someRecentlyPlayed = (): MusicRecentlyPlayedItem[] =>
  [
    {
      kind: 'album',
      album: {
        id: '00000000-0000-4000-8000-00000000a1b1',
        libraryId: '00000000-0000-4000-8000-00000000f1f1',
        title: 'Pure Heroine',
        artist: { id: '00000000-0000-4000-8000-00000000a7a7', name: 'Lorde' },
        year: 2013,
        genres: [],
        hasArtwork: true,
        isCompilation: false,
        trackCount: 10,
        durationSeconds: 2220,
        addedAt: '2026-01-01T00:00:00.000Z',
      },
    },
    {
      kind: 'artist',
      artist: {
        id: '00000000-0000-4000-8000-00000000a7a8',
        libraryId: '00000000-0000-4000-8000-00000000f1f1',
        name: 'Radiohead',
        hasImage: true,
        imageAlbumId: null,
        albumCount: 3,
        trackCount: 36,
        isFavourite: false,
      },
    },
    {
      kind: 'playlist',
      playlist: {
        id: '00000000-0000-4000-8000-00000000d0d0',
        name: 'Road trip',
        description: null,
        isShared: false,
        isOrdered: true,
        isMine: true,
        owner: null,
        entryCount: 12,
        lostCount: 0,
        missingCount: 0,
        durationSeconds: 2400,
        artworkAlbumIds: ['00000000-0000-4000-8000-00000000a1b1'],
        hasOwnArtwork: false,
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    },
    {
      kind: 'mix',
      mix: {
        id: 'daily-1',
        kind: 'daily',
        title: 'Daily Mix 1',
        detail: 'Lorde, Radiohead and more',
        trackCount: 50,
        coverAlbumIds: ['00000000-0000-4000-8000-00000000a1b1'],
      },
    },
    { kind: 'liked' },
  ].map((item) => MusicRecentlyPlayedItemSchema.parse(item));

export { someRecentlyPlayed };
