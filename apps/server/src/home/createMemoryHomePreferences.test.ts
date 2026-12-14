import { describe, expect, it } from 'vitest';
import { createMemoryHomePreferences } from './createMemoryHomePreferences';

const ANIME = '7c1d1a52-3c6e-4f0b-9d55-1b2f4a7e9c01';

describe('createMemoryHomePreferences', () => {
  it('reads a profile that chose nothing as keeping nothing off its home page', async () => {
    await expect(createMemoryHomePreferences().read('pat')).resolves.toEqual({
      leftOutLibraryIds: [],
      leftOutGenres: [],
      leftOutSections: [],
    });
  });

  it('keeps each change by itself, leaving the list it did not name as it was', async () => {
    const preferences = createMemoryHomePreferences();

    await preferences.change('pat', { leftOutLibraryIds: [ANIME, ANIME] });

    await expect(preferences.change('pat', { leftOutGenres: ['Animation'] })).resolves.toEqual({
      leftOutLibraryIds: [ANIME],
      leftOutGenres: ['Animation'],
      leftOutSections: [],
    });
    await expect(
      preferences.change('pat', { leftOutSections: ['music', 'music'] }),
    ).resolves.toEqual({
      leftOutLibraryIds: [ANIME],
      leftOutGenres: ['Animation'],
      leftOutSections: ['music'],
    });
  });
});
