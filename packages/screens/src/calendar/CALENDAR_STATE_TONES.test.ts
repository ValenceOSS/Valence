import { describe, expect, it } from 'vitest';
import { CALENDAR_STATE_TONES } from './CALENDAR_STATE_TONES';

describe('CALENDAR_STATE_TONES', () => {
  it('colours what is in hand, on its way and wanted apart from what is not out yet', () => {
    expect(CALENDAR_STATE_TONES.available).toBe('success');
    expect(CALENDAR_STATE_TONES.downloading).toBe('working');
    expect(CALENDAR_STATE_TONES.wanted).toBe('warning');
    expect(CALENDAR_STATE_TONES.notOutYet).toBe('quiet');
  });
});
