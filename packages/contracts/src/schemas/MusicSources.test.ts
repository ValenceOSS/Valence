import { describe, expect, it } from 'vitest';
import {
  MUSIC_SOURCES_DEFAULTS,
  MusicSourcesAnswerSchema,
  MusicSourcesSchema,
} from './MusicSources';

describe('MusicSourcesSchema', () => {
  it('takes every kind of source once, in any order', () => {
    expect(
      MusicSourcesSchema.safeParse({ songs: ['usenet', 'soulseek', 'torrent'], albums: null })
        .success,
    ).toBe(true);
  });

  it('refuses an order missing a kind, or naming one twice', () => {
    expect(
      MusicSourcesSchema.safeParse({ songs: ['soulseek', 'torrent'], albums: null }).success,
    ).toBe(false);
    expect(
      MusicSourcesSchema.safeParse({ songs: ['soulseek', 'torrent', 'torrent'], albums: null })
        .success,
    ).toBe(false);
  });

  it('starts songs on Soulseek and leaves albums unordered', () => {
    expect(MUSIC_SOURCES_DEFAULTS).toEqual({
      songs: ['soulseek', 'torrent', 'usenet'],
      albums: null,
    });
  });
});

describe('MusicSourcesAnswerSchema', () => {
  it('reads the orders with the kinds of source the server has', () => {
    expect(
      MusicSourcesAnswerSchema.parse({ ...MUSIC_SOURCES_DEFAULTS, available: ['torrent'] })
        .available,
    ).toEqual(['torrent']);
    expect(
      MusicSourcesAnswerSchema.safeParse({ ...MUSIC_SOURCES_DEFAULTS, available: ['direct'] })
        .success,
    ).toBe(false);
  });
});
