import { describe, expect, it, vi } from 'vitest';
import { StillAnimation } from '@ValenceLabs/core/testing/StillAnimation';
import { resetContent } from './resetContent';

describe('resetContent', () => {
  it('stops what the items were doing', () => {
    const popup = document.createElement('div');
    const item = document.createElement('div');
    popup.append(item);
    const running = new StillAnimation();
    const cancel = vi.spyOn(running, 'cancel');
    vi.spyOn(item, 'getAnimations').mockReturnValue([running]);
    resetContent(popup);
    expect(cancel).toHaveBeenCalled();
  });
});
