import { describe, expect, it } from 'vitest';
import { MusicPreferencesChangeSchema, MusicPreferencesSchema } from './MusicPreferences';

const SAVED = {
  country: 'GB',
  homeCountry: 'GB',
  order: ['madeForYou', 'quickPicks'],
  hidden: ['popularStations'],
  hero: 'recentlyPlayed',
  heroLeavesOutRequests: true,
};

describe('MusicPreferences', () => {
  it('reads what a profile chose for its music', () => {
    expect(MusicPreferencesSchema.parse(SAVED)).toEqual(SAVED);
  });

  it('refuses a country that is not two capital letters', () => {
    expect(MusicPreferencesSchema.safeParse({ ...SAVED, country: 'gbr' }).success).toBe(false);
  });

  it('refuses a section of the music home there is not', () => {
    expect(MusicPreferencesChangeSchema.safeParse({ hidden: ['weather'] }).success).toBe(false);
  });

  it('takes a change of only one thing, or of the country back to none', () => {
    expect(MusicPreferencesChangeSchema.parse({ country: null })).toEqual({ country: null });
    expect(MusicPreferencesChangeSchema.parse({ hero: 'off' })).toEqual({ hero: 'off' });
  });
});
