import { describe, expect, it } from 'vitest';
import { AiringSeasonSchema } from './AiringSeasonSchema';

describe('AiringSeasonSchema', () => {
  it('reads back a season as it was kept', () => {
    const season = {
      seasonNumber: 2,
      episodes: [{ episodeNumber: 1, title: 'One', airDate: '2026-12-10', stillUrl: null }],
    };

    expect(AiringSeasonSchema.parse(season)).toEqual(season);
  });

  it('refuses something kept in another shape', () => {
    expect(AiringSeasonSchema.safeParse({ seasonNumber: 2 }).success).toBe(false);
  });
});
