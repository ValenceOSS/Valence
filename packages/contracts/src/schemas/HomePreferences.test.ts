import { describe, expect, it } from 'vitest';
import { HomePreferencesChangeSchema, HomePreferencesSchema } from './HomePreferences';

const LIBRARY = '7c1d1a52-3c6e-4f0b-9d55-1b2f4a7e9c01';

describe('HomePreferences', () => {
  it('reads what a profile keeps off its home page', () => {
    const saved = { leftOutLibraryIds: [LIBRARY], leftOutGenres: ['Animation'] };

    expect(HomePreferencesSchema.parse(saved)).toEqual(saved);
  });

  it('reads an answer that leaves nothing out as leaving nothing out', () => {
    expect(HomePreferencesSchema.parse({})).toEqual({ leftOutLibraryIds: [], leftOutGenres: [] });
  });

  it('takes a change of only one list', () => {
    expect(HomePreferencesChangeSchema.parse({ leftOutGenres: [' Drama '] })).toEqual({
      leftOutGenres: ['Drama'],
    });
  });

  it('refuses a library that is not an id, and a genre with no name', () => {
    expect(HomePreferencesChangeSchema.safeParse({ leftOutLibraryIds: ['anime'] }).success).toBe(
      false,
    );
    expect(HomePreferencesChangeSchema.safeParse({ leftOutGenres: ['  '] }).success).toBe(false);
  });
});
