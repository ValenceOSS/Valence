import { describe, expect, it } from 'vitest';
import { FITTED_SECTIONS } from '@ValenceScreens/components/ValenceShell/FITTED_SECTIONS';

describe('FITTED_SECTIONS', () => {
  it('fits music and live TV to the window and leaves home to scroll', () => {
    expect(FITTED_SECTIONS.has('music')).toBe(true);
    expect(FITTED_SECTIONS.has('live')).toBe(true);
    expect(FITTED_SECTIONS.has('calendar')).toBe(true);
    expect(FITTED_SECTIONS.has('home')).toBe(false);
  });
});
