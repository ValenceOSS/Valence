import { describe, expect, it } from 'vitest';
import { MEDIA_PLAYER_TIMES } from './MEDIA_PLAYER_TIMES';

describe('MEDIA_PLAYER_TIMES', () => {
  it('rests the controls after a moment, and jumps a few seconds at a time', () => {
    expect(MEDIA_PLAYER_TIMES.restsAfter).toBeGreaterThanOrEqual(2000);
    expect(MEDIA_PLAYER_TIMES.jump).toBe(10);
  });
});
