import { aTrack } from '@ValenceClient/testing/aTrack';
import { rowsOf } from '@ValenceTv/screens/MusicCollection/rowsOf';

const aSong = (title: string) => ({
  title,
  artist: 'Bicep',
  album: null,
  releaseId: null,
  seconds: null,
  previewUrl: null,
  isRequested: false,
});

describe('rowsOf', () => {
  it('puts each song the library does not have in its place among the ones it does', () => {
    const rows = rowsOf({
      tracks: [aTrack(1), aTrack(2)],
      missing: [
        { before: 0, ...aSong('First') },
        { before: 1, ...aSong('Middle') },
        { before: 2, ...aSong('Last') },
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
