import { describe, expect, it } from 'vitest';
import { badgeStyles } from './badgeStyles';

describe('badgeStyles', () => {
  it('fills an error badge with the error colour', () => {
    expect(badgeStyles({ tone: 'error', size: 'sm' })).toContain('[--tone:var(--color-error)]');
  });

  it('sets a count in small bold figures', () => {
    expect(badgeStyles({ tone: 'quiet', size: 'count' })).toContain('font-semibold');
  });

  it('draws a dashed badge with no fill', () => {
    expect(badgeStyles({ tone: 'dashed', size: 'sm' })).toContain('bg-transparent');
  });
});
