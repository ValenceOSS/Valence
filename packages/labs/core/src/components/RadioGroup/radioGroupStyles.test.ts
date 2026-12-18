import { describe, expect, it } from 'vitest';
import { radioGroupStyles } from './radioGroupStyles';

describe('radioGroupStyles', () => {
  it('sizes the dot and the text together', () => {
    expect(radioGroupStyles({ size: 'lg' })).toContain('[--b:22px]');
  });
});
