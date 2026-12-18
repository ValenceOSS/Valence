import { describe, expect, it } from 'vitest';
import { buttonStyles } from './buttonStyles';

describe('buttonStyles', () => {
  it('fills a primary button with the primary colour', () => {
    expect(buttonStyles({ variant: 'primary' })).toContain('[--tone:var(--color-primary)]');
  });

  it('keeps a subtle button muted until it is pointed at', () => {
    expect(buttonStyles({ variant: 'subtle' })).toContain('hover:text-text');
  });

  it('makes an icon-only button as wide as it is tall', () => {
    expect(buttonStyles({ iconOnly: true })).toContain('w-(--h)');
  });

  it('rounds a pill to half its height', () => {
    expect(buttonStyles({ shape: 'pill' })).toContain('[--radius:999px]');
  });

  it('only lifts a button with a shadow when it has a fill', () => {
    expect(buttonStyles({ variant: 'primary', shadow: true })).toContain(
      '[box-shadow:var(--shadow-raise)]',
    );
    expect(buttonStyles({ variant: 'ghost', shadow: true })).not.toContain(
      '[box-shadow:var(--shadow-raise)]',
    );
  });
});
