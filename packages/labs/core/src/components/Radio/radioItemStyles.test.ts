import { describe, expect, it } from 'vitest';
import { radioItemStyles } from './radioItemStyles';

describe('radioItemStyles', () => {
  it('outlines a chosen tile', () => {
    expect(radioItemStyles({ look: 'tiles' })).toContain(
      'data-checked:[box-shadow:inset_0_0_0_1.5px',
    );
  });

  it('shades a chosen row', () => {
    expect(radioItemStyles({ look: 'rows' })).toContain('data-checked:bg-wash-hover');
  });
});
