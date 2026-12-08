import { describe, expect, it } from 'vitest';
import { monogramOf } from './monogramOf';

describe('monogramOf', () => {
  it('takes the first letter of the first two words', () => {
    expect(monogramOf('BBC Radio 6 Music')).toBe('BR');
  });

  it('takes one letter from a title of one word', () => {
    expect(monogramOf('lbc')).toBe('L');
  });

  it('passes over marks before a word’s first letter', () => {
    expect(monogramOf('"Christmas" - Hits')).toBe('CH');
  });

  it('gives nothing where no word has a letter', () => {
    expect(monogramOf('— !')).toBe('');
  });
});
