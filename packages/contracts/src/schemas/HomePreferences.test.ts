import { describe, expect, it } from 'vitest';
import { HomePreferencesChangeSchema, HomePreferencesSchema } from './HomePreferences';

const LIBRARY = '7c1d1a52-3c6e-4f0b-9d55-1b2f4a7e9c01';

describe('HomePreferences', () => {
  it('reads what a profile keeps off its home page', () => {
    const saved = {
      leftOutLibraryIds: [LIBRARY],
      leftOutGenres: ['Animation'],
      leftOutSections: ['music'],
    };

    expect(HomePreferencesSchema.parse(saved)).toEqual(saved);
  });

  it('reads an answer that leaves nothing out as leaving nothing out', () => {
    expect(HomePreferencesSchema.parse({})).toEqual({
      leftOutLibraryIds: [],
      leftOutGenres: [],
      leftOutSections: [],
    });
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

  it('takes music and audiobooks as sections to leave off, and nothing else', () => {
    expect(HomePreferencesChangeSchema.parse({ leftOutSections: ['audiobooks'] })).toEqual({
      leftOutSections: ['audiobooks'],
    });
    expect(HomePreferencesChangeSchema.safeParse({ leftOutSections: ['podcasts'] }).success).toBe(
      false,
    );
  });

  it('reads a section it does not know yet, from a newer server, without failing', () => {
    expect(HomePreferencesSchema.parse({ leftOutSections: ['podcasts'] }).leftOutSections).toEqual([
      'podcasts',
    ]);
  });
});
