import { describe, expect, it } from 'vitest';
import { slugOf } from './slugOf';

describe('slugOf', () => {
  it('lower-cases words and joins them with hyphens', () => {
    expect(slugOf('  Hold to confirm! ')).toBe('hold-to-confirm');
  });
});
