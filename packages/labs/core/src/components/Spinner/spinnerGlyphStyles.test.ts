import { describe, expect, it } from 'vitest';
import { spinnerGlyphStyles } from './spinnerGlyphStyles';

describe('spinnerGlyphStyles', () => {
  it('draws the glyph in only when it is the one shown', () => {
    expect(spinnerGlyphStyles({ shown: true })).toContain('[stroke-dashoffset:0]');
    expect(spinnerGlyphStyles({ shown: false })).toContain('opacity-0');
  });
});
