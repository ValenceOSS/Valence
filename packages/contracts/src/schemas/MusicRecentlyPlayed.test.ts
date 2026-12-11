import { describe, expect, it } from 'vitest';
import { MusicRecentlyPlayedSchema } from './MusicRecentlyPlayed';

describe('MusicRecentlyPlayed', () => {
  it('reads liked songs among what was played, and refuses a kind it does not know', () => {
    expect(MusicRecentlyPlayedSchema.parse({ items: [{ kind: 'liked' }] }).items).toEqual([
      { kind: 'liked' },
    ]);
    expect(MusicRecentlyPlayedSchema.safeParse({ items: [{ kind: 'songs' }] }).success).toBe(false);
  });
});
