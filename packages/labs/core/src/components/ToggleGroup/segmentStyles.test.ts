import { describe, expect, it } from 'vitest';
import { segmentStyles } from './segmentStyles';

describe('segmentStyles', () => {
  it('keeps the hook other rules reach for', () => {
    expect(segmentStyles().split(' ')).toContain('v-segment');
  });
});
