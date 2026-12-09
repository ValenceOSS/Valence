import { describe, expect, it } from 'vitest';
import { MUSIC_HOME_SECTIONS } from '@ValenceContracts/schemas/MusicPreferences';
import { describeMusicHomeSection } from './describeMusicHomeSection';

describe('describeMusicHomeSection', () => {
  it('names a section and says what it holds', () => {
    expect(describeMusicHomeSection('recents')).toEqual({
      name: 'Recents',
      about: 'The albums you played lately.',
    });
  });

  it('names every section and gives each a line of its own', () => {
    const described = MUSIC_HOME_SECTIONS.map(describeMusicHomeSection);

    expect(new Set(described.map(({ about }) => about)).size).toBe(MUSIC_HOME_SECTIONS.length);
    expect(described.every(({ name }) => name.length > 0)).toBe(true);
  });
});
