import { describe, expect, it } from 'vitest';
import { radioCheckStyles } from './radioCheckStyles';

describe('radioCheckStyles', () => {
  it('pins the tick to the corner of a tile', () => {
    expect(radioCheckStyles({ look: 'tiles' })).toContain('absolute');
  });
});
