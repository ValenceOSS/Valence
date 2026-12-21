import { describe, expect, it } from 'vitest';
import { segmentMarkStyles } from './segmentMarkStyles';

describe('segmentMarkStyles', () => {
  it('keeps the mark behind the segments', () => {
    expect(segmentMarkStyles().split(' ')).toContain('pointer-events-none');
  });
});
