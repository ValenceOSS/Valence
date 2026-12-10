import { aTrack } from '@ValenceClient/testing/aTrack';
import { rowsOf } from '@ValenceTv/screens/MusicCollection/rowsOf';
import type { ArtistTopSong } from '@ValenceContracts/schemas/ArtistTopSongs';

const aSong = (title: string): ArtistTopSong => ({
  title,
  album: null,
  seconds: null,
  previewUrl: null,
  coverUrl: null,
  track: null,
});

describe('rowsOf', () => {
  it('puts each song the library does not have in its place among the ones it does', () => {
    const rows = rowsOf({
      tracks: [aTrack(1), aTrack(2)],
      missing: [
        { before: 0, song: aSong('First') },
        { before: 1, song: aSong('Middle') },
        { before: 2, song: aSong('Last') },
      ],
    });

    expect(
      rows.map((row) => (row.kind === 'track' ? `${row.at.toString()}` : row.song.title)),
    ).toEqual(['First', '0', 'Middle', '1', 'Last']);
  });

  it('is the songs alone where nothing is missing', () => {
    expect(rowsOf({ tracks: [aTrack(1)], missing: [] })).toEqual([
      { kind: 'track', key: `${aTrack(1).id}:0`, track: aTrack(1), at: 0 },
    ]);
  });
});
