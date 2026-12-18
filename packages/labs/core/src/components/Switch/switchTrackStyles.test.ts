import { describe, expect, it } from 'vitest';
import { switchTrackStyles } from './switchTrackStyles';

describe('switchTrackStyles', () => {
  it('puts the track before the label in a plain switch', () => {
    expect(switchTrackStyles({ first: true, described: false })).toContain('-order-1');
  });

  it('drops the track to sit on the first line of a described label', () => {
    expect(switchTrackStyles({ first: false, described: true })).toContain('mt-[');
  });
});
