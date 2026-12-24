import { describe, expect, it } from 'vitest';
import { JUMP_KEYS } from './JUMP_KEYS';

describe('JUMP_KEYS', () => {
  it('jumps back on the left arrow and ahead on the right', () => {
    expect(JUMP_KEYS.ArrowLeft).toBe(-1);
    expect(JUMP_KEYS.ArrowRight).toBe(1);
    expect(JUMP_KEYS.Home).toBeUndefined();
  });
});
