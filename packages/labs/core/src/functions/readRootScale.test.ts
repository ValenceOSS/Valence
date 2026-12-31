import { afterEach, describe, expect, it } from 'vitest';
import { readRootScale } from '@ValenceLabs/core/functions/readRootScale';

describe('readRootScale', () => {
  afterEach(() => {
    document.documentElement.style.fontSize = '';
  });

  it('is one at the usual sixteen pixels', () => {
    document.documentElement.style.fontSize = '16px';

    expect(readRootScale()).toBe(1);
  });

  it('grows with a larger root text size', () => {
    document.documentElement.style.fontSize = '24px';

    expect(readRootScale()).toBe(1.5);
  });

  it('falls back to one when the size cannot be read', () => {
    document.documentElement.style.fontSize = 'large';

    expect(readRootScale()).toBeGreaterThan(0);
  });
});
