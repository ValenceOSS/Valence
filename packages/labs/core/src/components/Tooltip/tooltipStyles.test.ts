import { describe, expect, it } from 'vitest';
import { tooltipStyles } from './tooltipStyles';

describe('tooltipStyles', () => {
  it('lets a shared tooltip take the size of what it says', () => {
    expect(tooltipStyles({ grouped: true })).toContain('w-[var(--popup-width,auto)]');
  });

  it('closes a single tooltip quicker than it opens', () => {
    expect(tooltipStyles({ grouped: false })).toContain(
      'data-ending-style:not-data-instant:duration-[0.1s,0.1s]',
    );
  });
});
