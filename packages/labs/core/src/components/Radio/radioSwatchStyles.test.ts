import { describe, expect, it } from 'vitest';
import { radioSwatchStyles } from './radioSwatchStyles';

describe('radioSwatchStyles', () => {
  it('grows a swatch under a fine pointer', () => {
    expect(radioSwatchStyles()).toContain('[transform:scale(1.1)]');
  });
});
