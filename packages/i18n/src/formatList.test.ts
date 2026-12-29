import { describe, expect, it } from 'vitest';
import { formatList } from './formatList';

describe('formatList', () => {
  it('writes names as one list', () => {
    expect(formatList(['Alien', 'Heat', 'Dune'])).toBe('Alien, Heat, and Dune');
  });
});
