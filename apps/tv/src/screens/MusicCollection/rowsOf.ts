import type { Collection } from '@ValenceTv/screens/MusicCollection/useCollection';
import type { MusicTrack } from '@ValenceContracts/schemas/Music';
import type { ArtistTopSong } from '@ValenceContracts/schemas/ArtistTopSongs';

type CollectionRow =
  | { kind: 'track'; key: string; track: MusicTrack; at: number }
  | { kind: 'missing'; key: string; song: ArtistTopSong };

/**
 * A music page's rows in the order they are shown: its songs, with the songs the library does not
 * have each in its place among them.
 *
 * @param collection - What the page holds.
 * @returns Its rows.
 */
const rowsOf = (collection: Pick<Collection, 'tracks' | 'missing'>): CollectionRow[] => {
  const missingAt = (at: number): CollectionRow[] =>
    collection.missing.flatMap((one, which) =>
      one.before === at
        ? [
            {
              kind: 'missing',
              key: `missing:${which.toString()}:${one.song.title}`,
              song: one.song,
            },
          ]
        : [],
    );

  return [
    ...collection.tracks.flatMap((track, at): CollectionRow[] => [
      ...missingAt(at),
      { kind: 'track', key: `${track.id}:${at.toString()}`, track, at },
    ]),
    ...missingAt(collection.tracks.length),
  ];
};

export type { CollectionRow };

export { rowsOf };
