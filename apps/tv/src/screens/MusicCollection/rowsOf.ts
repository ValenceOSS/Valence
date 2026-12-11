import type { Collection, MissingSong } from '@ValenceTv/screens/MusicCollection/useCollection';
import type { MusicTrack } from '@ValenceContracts/schemas/Music';

type CollectionRow =
  | { kind: 'track'; key: string; track: MusicTrack; at: number }
  | { kind: 'missing'; key: string; song: MissingSong };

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
              key: `missing:${which.toString()}:${one.title}`,
              song: one,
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
