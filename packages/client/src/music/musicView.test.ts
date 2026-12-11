import { describe, expect, it } from 'vitest';
import { readMusicView, writeMusicView } from '@ValenceClient/music/musicView';
import type { MusicView } from '@ValenceClient/music/musicView';

const ID = '00000000-0000-4000-8000-000000000001';

describe('musicView', () => {
  it('opens on the front page where nothing is said', () => {
    expect(readMusicView(null)).toEqual({ kind: 'home' });
    expect(readMusicView('')).toEqual({ kind: 'home' });
  });

  it.each<MusicView>([
    { kind: 'album', id: ID },
    { kind: 'artist', id: ID },
    { kind: 'playlist', id: ID },
    { kind: 'playlist', id: ID, isRequestingMissing: true },
    { kind: 'liked' },
    { kind: 'mix', id: 'decade-2020' },
    { kind: 'lyrics' },
    { kind: 'search', query: 'sleep token' },
  ])('reads back what it wrote for $kind', (view) => {
    expect(readMusicView(writeMusicView(view))).toEqual(view);
  });

  it('leads to a playlist with its missing songs being requested', () => {
    expect(readMusicView(`playlist:${ID}:request`)).toEqual({
      kind: 'playlist',
      id: ID,
      isRequestingMissing: true,
    });
    expect(readMusicView('playlist::request')).toEqual({ kind: 'playlist', id: ':request' });
  });

  it('writes nothing for the front page', () => {
    expect(writeMusicView({ kind: 'home' })).toBeNull();
  });

  it('keeps a colon inside what was searched for', () => {
    expect(readMusicView('search:intro: part 1')).toEqual({
      kind: 'search',
      query: 'intro: part 1',
    });
  });

  it('opens the front page for something it does not know', () => {
    expect(readMusicView('nonsense:1')).toEqual({ kind: 'home' });
    expect(readMusicView('podcast:')).toEqual({ kind: 'home' });
    expect(readMusicView('album:')).toEqual({ kind: 'home' });
  });

  it('reads and writes a podcast, and a mix asking for its missing songs', () => {
    expect(readMusicView('podcast:itunes:1')).toEqual({ kind: 'podcast', id: 'itunes:1' });
    expect(
      readMusicView(writeMusicView({ kind: 'mix', id: 'm1', isRequestingMissing: true })),
    ).toEqual({
      kind: 'mix',
      id: 'm1',
      isRequestingMissing: true,
    });
  });

  it('reads and writes a playlist the editors made, by the name the shelves give it', () => {
    expect(readMusicView('editors:apple:pl.1')).toEqual({ kind: 'editors', id: 'apple:pl.1' });
    expect(writeMusicView({ kind: 'editors', id: 'apple:pl.1' })).toBe('editors:apple:pl.1');
    expect(readMusicView('folder:f1')).toEqual({ kind: 'folder', id: 'f1' });
    expect(writeMusicView({ kind: 'folder', id: 'f1' })).toBe('folder:f1');
  });

  it('reads and writes the whole chart of podcasts or of one category, and neither where it is not one', () => {
    expect(readMusicView('podcasts:1303')).toEqual({ kind: 'podcasts', chart: '1303' });
    expect(writeMusicView({ kind: 'podcasts', chart: '1303' })).toBe('podcasts:1303');
    expect(readMusicView('podcasts:top')).toEqual({ kind: 'podcasts', chart: 'top' });
    expect(writeMusicView({ kind: 'podcasts', chart: 'top' })).toBe('podcasts:top');
    expect(readMusicView('podcasts:comedy')).toEqual({ kind: 'podcasts' });
  });

  it('reads and writes the pages of the library', () => {
    for (const kind of [
      'albums',
      'compilations',
      'artists',
      'playlists',
      'songs',
      'podcasts',
      'radio',
      'audiobooks',
    ] as const) {
      expect(readMusicView(writeMusicView({ kind }))).toEqual({ kind });
    }
  });
});
