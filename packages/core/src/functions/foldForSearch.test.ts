import { describe, expect, it } from 'vitest';
import { foldForSearch } from './foldForSearch';

describe('foldForSearch', () => {
  it('drops accents and case', () => {
    expect(foldForSearch('Amélie')).toBe('amelie');
  });

  it('makes runs of spaces one and trims the ends', () => {
    expect(foldForSearch('  the   Office ')).toBe('the office');
  });
});
