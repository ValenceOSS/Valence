import { describe, expect, it } from 'vitest';
import { progressStyles } from './progressStyles';

describe('progressStyles', () => {
  it('takes its colour from the tone and its wave from the tokens', () => {
    const wave = progressStyles({ tone: 'error', shape: 'wave', full: false });
    expect(wave).toContain('[--tone:var(--color-error)]');
    expect(wave).toContain('[--wave:var(--progress-wave)]');
  });

  it('runs the full width when asked', () => {
    expect(progressStyles({ tone: 'primary', shape: 'bar', full: true })).toContain('w-full');
  });
});
