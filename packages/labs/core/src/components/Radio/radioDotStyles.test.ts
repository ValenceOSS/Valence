import { describe, expect, it } from 'vitest';
import { radioDotStyles } from './radioDotStyles';

describe('radioDotStyles', () => {
  it('drops the dot onto the first line of a described label', () => {
    expect(radioDotStyles({ described: true })).toContain('mt-[calc(');
  });
});
