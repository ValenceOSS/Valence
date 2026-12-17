import { describe, expect, it } from 'vitest';
import { art } from './art';

describe('art', () => {
  it('points at the artwork folder', () => {
    expect(art('dune.jpg')).toBe('/art/dune.jpg');
  });
});
