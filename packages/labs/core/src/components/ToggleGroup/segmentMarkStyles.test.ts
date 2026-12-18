import { describe, expect, it } from 'vitest';
import { segmentMarkStyles } from './segmentMarkStyles';

describe('segmentMarkStyles', () => {
  it('keeps the hook other rules reach for', () => {
    expect(segmentMarkStyles().split(' ')).toContain('v-segment-mark');
  });
});
