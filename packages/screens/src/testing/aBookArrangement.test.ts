import { describe, expect, it } from 'vitest';
import { aBookArrangement } from './aBookArrangement';

describe('aBookArrangement', () => {
  it('starts by title with nothing narrowed', () => {
    expect(aBookArrangement()).toEqual({
      sort: 'title',
      chosen: new Set(),
      status: null,
      size: 'medium',
    });
  });

  it('takes the choices given instead', () => {
    expect(aBookArrangement({ sort: 'author' }).sort).toBe('author');
  });
});
