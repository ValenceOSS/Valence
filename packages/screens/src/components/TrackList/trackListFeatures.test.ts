import { describe, expect, it } from 'vitest';
import { trackListFeatures } from './trackListFeatures';

describe('trackListFeatures', () => {
  it('can sort the rows', () => {
    expect(Object.keys(trackListFeatures)).toContain('rowSortingFeature');
  });
});
