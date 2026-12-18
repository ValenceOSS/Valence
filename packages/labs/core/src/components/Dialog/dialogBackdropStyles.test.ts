import { describe, expect, it } from 'vitest';
import { dialogBackdropStyles } from './dialogBackdropStyles';

describe('dialogBackdropStyles', () => {
  it('fades the backdrop in and out', () => {
    expect(dialogBackdropStyles()).toContain(
      '[&:is([data-starting-style],[data-ending-style])]:opacity-0',
    );
  });
});
