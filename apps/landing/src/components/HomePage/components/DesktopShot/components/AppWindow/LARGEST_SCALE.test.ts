import { describe, expect, it } from 'vitest';
import { LARGEST_SCALE } from '@ValenceLanding/components/HomePage/components/DesktopShot/components/AppWindow/LARGEST_SCALE';

describe('LARGEST_SCALE', () => {
  it('shrinks the app rather than magnifying it, until it would be laid out too wide', () => {
    expect(LARGEST_SCALE).toBeGreaterThan(0);
    expect(LARGEST_SCALE).toBeLessThan(1);
  });
});
