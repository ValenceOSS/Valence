import { describe, expect, it } from 'vitest';
import { MEDIA_PLAYER_LABELS } from './MEDIA_PLAYER_LABELS';

describe('MEDIA_PLAYER_LABELS', () => {
  it('names every control in English', () => {
    expect(MEDIA_PLAYER_LABELS.play).toBe('Play');
    expect(MEDIA_PLAYER_LABELS.leaveFullScreen).toBe('Leave full screen');
  });
});
