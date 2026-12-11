import { describe, expect, it } from 'vitest';
import { fillGaps } from './fillGaps';

describe('fillGaps', () => {
  it('fills each gap from what is given, and leaves a gap with nothing given as written', () => {
    expect(fillGaps('{count} of {total}', { count: 3 })).toBe('3 of {total}');
    expect(fillGaps('It is {missing}.', {})).toBe('It is {missing}.');
  });

  it('keeps the full stop after a gap, unless what fills it already ends a sentence', () => {
    expect(
      fillGaps('{title} failed: {reason}. Trying again.', { title: 'Dune', reason: 'Gone' }),
    ).toBe('Dune failed: Gone. Trying again.');
    expect(
      fillGaps('{title} failed: {reason}. Trying again.', {
        title: 'Dune',
        reason: 'Soulseek says it failed.',
      }),
    ).toBe('Dune failed: Soulseek says it failed. Trying again.');
    expect(fillGaps('{reason}.', { reason: 'Is it gone?' })).toBe('Is it gone?');
    expect(fillGaps('Version {version}.', { version: 1.5 })).toBe('Version 1.5.');
  });
});
