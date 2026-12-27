import { describe, expect, it } from 'vitest';
import { lettersFoldingTo } from './lettersFoldingTo';

describe('lettersFoldingTo', () => {
  it('gives the accented forms of a letter, in either case', () => {
    expect(lettersFoldingTo('e')).toContain('é');
    expect(lettersFoldingTo('e')).toContain('É');
    expect(lettersFoldingTo('и')).toContain('й');
  });

  it('gives the letters that stand for a pair', () => {
    expect(lettersFoldingTo('ae')).toContain('Æ');
    expect(lettersFoldingTo('ss')).toContain('ß');
  });

  it('gives nothing for a letter with no other form', () => {
    expect(lettersFoldingTo('進')).toBe('');
  });
});
