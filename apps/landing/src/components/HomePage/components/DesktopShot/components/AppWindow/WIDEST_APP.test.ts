import { describe, expect, it } from 'vitest';
import { APP_WIDTH } from '@ValenceLanding/components/HomePage/components/DesktopShot/components/AppWindow/APP_WIDTH';
import { WIDEST_APP } from '@ValenceLanding/components/HomePage/components/DesktopShot/components/AppWindow/WIDEST_APP';

describe('WIDEST_APP', () => {
  it('lets the app grow past its narrowest width, but only so far', () => {
    expect(WIDEST_APP).toBeGreaterThan(APP_WIDTH);
    expect(WIDEST_APP).toBeLessThan(APP_WIDTH * 2);
  });
});
