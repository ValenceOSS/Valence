import { describe, expect, it } from 'vitest';
import { shadeAt } from '@ValenceMetrics/components/ShareCard/shadeAt';

describe('shadeAt', () => {
  it('gives the largest answer the accent', () => {
    expect(shadeAt(0)).toBe('bg-accent');
  });

  it('gives every answer past the fourth the same muted colour', () => {
    expect(shadeAt(4)).toBe(shadeAt(9));
    expect(shadeAt(4)).not.toBe(shadeAt(3));
  });
});
