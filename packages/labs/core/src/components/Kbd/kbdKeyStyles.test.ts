import { describe, expect, it } from 'vitest';
import { kbdKeyStyles } from './kbdKeyStyles';

const key = {
  size: 'md',
  variant: 'secondary',
  tone: 'page',
  wide: false,
  symbol: false,
  look: 'cap',
} as const;

describe('kbdKeyStyles', () => {
  it('squares off a single-character key', () => {
    expect(kbdKeyStyles(key)).toContain('w-(--k)');
  });

  it('clears the cap of an outlined key over a picture', () => {
    expect(kbdKeyStyles({ ...key, variant: 'outline', tone: 'overlay' })).toContain(
      '[--edge:var(--kbd-overlay-outline-edge)]',
    );
  });

  it('draws plain keys as bare letters', () => {
    expect(kbdKeyStyles({ ...key, look: 'plain' })).toContain('bg-transparent');
  });
});
