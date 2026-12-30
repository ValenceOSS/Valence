import { describe, expect, it } from 'vitest';
import { monogramOf } from '@ValenceLabs/core/components/MonogramArt/monogramOf';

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

  it('takes letters from any script', () => {
    expect(monogramOf('Ελληνικά Νέα')).toBe('ΕΝ');
    expect(monogramOf('שלום עולם')).toBe('שע');
    expect(monogramOf('千と千尋の神隠し')).toBe('千');
  });

  it('keeps a letter whole, with the accent or vowel sign it was written with', () => {
    expect(monogramOf('e\u0301cole')).toBe('É');
    expect(monogramOf('हिंदी')).toBe('हिं');
  });

  it('takes only the first letter of a ligature', () => {
    expect(monogramOf('ﬁre walk')).toBe('FW');
  });

  it('gives nothing where no word has a letter', () => {
    expect(monogramOf('— !')).toBe('');
  });
});
