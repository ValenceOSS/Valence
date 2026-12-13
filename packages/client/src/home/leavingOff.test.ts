import { describe, expect, it } from 'vitest';
import { leavingOff } from './leavingOff';

const WAS = { leftOutLibraryIds: ['anime'], leftOutGenres: ['Horror'] };

describe('leavingOff', () => {
  it('leaves a library or a genre off, or puts it back, as asked', () => {
    expect(leavingOff('library', 'films', true)(WAS)).toEqual({
      leftOutLibraryIds: ['anime', 'films'],
    });
    expect(leavingOff('genre', 'Horror', false)(WAS)).toEqual({ leftOutGenres: [] });
  });

  it('turns one the other way from how it is where not told which', () => {
    expect(leavingOff('library', 'anime')(WAS)).toEqual({ leftOutLibraryIds: [] });
    expect(leavingOff('genre', 'Drama')(WAS)).toEqual({ leftOutGenres: ['Horror', 'Drama'] });
  });
});
