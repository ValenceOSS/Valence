import { describe, expect, it } from 'vitest';
import { MusicPlayedFromSchema } from './MusicPlayedFrom';

describe('MusicPlayedFrom', () => {
  it('reads an album, and liked songs, which have no id of their own', () => {
    expect(MusicPlayedFromSchema.parse({ kind: 'album', id: 'a1' })).toEqual({
      kind: 'album',
      id: 'a1',
    });
    expect(MusicPlayedFromSchema.parse({ kind: 'liked', id: null })).toEqual({
      kind: 'liked',
      id: null,
    });
  });

  it('refuses a place it does not know, and an empty id', () => {
    expect(MusicPlayedFromSchema.safeParse({ kind: 'songs', id: null }).success).toBe(false);
    expect(MusicPlayedFromSchema.safeParse({ kind: 'album', id: '' }).success).toBe(false);
  });
});
