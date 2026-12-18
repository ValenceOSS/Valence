import { describe, expect, it } from 'vitest';
import { rollStyles } from './rollStyles';

describe('rollStyles', () => {
  it('sets the number in even-width figures', () => {
    expect(rollStyles()).toContain('tabular-nums');
  });
});
