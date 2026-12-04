import { describe, expect, it } from 'vitest';
import { buildBlends } from './buildBlends';
import type { CatalogueSong } from '@ValenceServer/music/MusicService';

const aSong = (at: number): CatalogueSong => ({
  id: `t${at.toString()}`,
  title: `Song ${at.toString()}`,
  albumId: `a${(at % 6).toString()}`,
  hasArtwork: true,
  year: null,
  genres: [],
  artists: [],
});

const SONGS = Array.from({ length: 20 }, (_, at) => aSong(at));

const played = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, at) => ({
    trackId: `t${(from + at).toString()}`,
    plays: 100 - at,
    lastPlayedAtMs: 0,
  }));

describe('buildBlends', () => {
  it('blends what this profile and another play most, each song once', () => {
    const [blend] = buildBlends({
      songs: SONGS,
      mine: played(0, 6),
      others: [{ id: 'sam', name: 'Sam', lately: played(4, 10) }],
      seed: 'today',
    });

    expect(blend).toMatchObject({
      id: 'blend-sam',
      kind: 'blend',
      title: 'Blend with Sam',
      detail: 'What you and Sam play most',
      faces: [],
    });
    expect(blend?.trackIds.toSorted()).toEqual(
      ['t0', 't1', 't2', 't3', 't4', 't5', 't6', 't7', 't8', 't9'].toSorted(),
    );
    expect(blend?.coverAlbumIds.length).toBeLessThanOrEqual(4);
  });

  it('shuffles a blend the same way for the same day', () => {
    const material = {
      songs: SONGS,
      mine: played(0, 8),
      others: [{ id: 'sam', name: 'Sam', lately: played(8, 16) }],
    };

    expect(buildBlends({ ...material, seed: 'a' })).toEqual(
      buildBlends({ ...material, seed: 'a' }),
    );
  });

  it('makes no blend with somebody who plays nothing here, or where too few songs are shared out', () => {
    expect(
      buildBlends({
        songs: SONGS,
        mine: played(0, 10),
        others: [
          { id: 'quiet', name: 'Quiet', lately: [] },
          {
            id: 'gone',
            name: 'Gone',
            lately: [{ trackId: 'missing', plays: 9, lastPlayedAtMs: 0 }],
          },
          { id: 'few', name: 'Few', lately: played(0, 3) },
        ],
        seed: 'x',
      }),
    ).toEqual([]);
    expect(
      buildBlends({
        songs: SONGS,
        mine: played(0, 2),
        others: [{ id: 'few', name: 'Few', lately: played(2, 4) }],
        seed: 'x',
      }),
    ).toEqual([]);
  });
});
