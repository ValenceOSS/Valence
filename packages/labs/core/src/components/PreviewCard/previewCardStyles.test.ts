import { describe, expect, it } from 'vitest';
import { previewCardStyles } from './previewCardStyles';

describe('previewCardStyles', () => {
  it('stacks a list of links in a column', () => {
    expect(previewCardStyles({ look: 'list' })).toContain('flex-col');
  });

  it('lets a grouped card take the size of what it shows', () => {
    expect(previewCardStyles({ look: 'grouped' })).toContain('w-[var(--popup-width,auto)]');
  });

  it('widens a card that leads with a picture', () => {
    expect(previewCardStyles({ look: 'media' })).toContain('w-[26.5rem]');
  });
});
