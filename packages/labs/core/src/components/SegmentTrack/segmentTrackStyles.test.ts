import { describe, expect, it } from 'vitest';
import { segmentTrackStyles } from './segmentTrackStyles';

describe('segmentTrackStyles', () => {
  it('sizes the buttons in it to a small segment', () => {
    expect(segmentTrackStyles()).toContain('[&>.v-btn]:[--h:28px]');
  });

  it('comes to the height of a small control when small', () => {
    expect(segmentTrackStyles({ size: 'sm' })).toContain('[&>.v-btn]:[--h:26px]');
  });
});
