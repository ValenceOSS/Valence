import { afterEach, describe, expect, it, vi } from 'vitest';
import { isApple } from './isApple';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('isApple', () => {
  it('knows a Mac', () => {
    vi.stubGlobal('navigator', { platform: 'MacIntel', userAgent: '' });
    expect(isApple()).toBe(true);
  });

  it('falls back to the user agent', () => {
    vi.stubGlobal('navigator', { platform: '', userAgent: 'Mozilla/5.0 (iPhone)' });
    expect(isApple()).toBe(true);
  });

  it('knows everything else is not', () => {
    vi.stubGlobal('navigator', { platform: 'Linux x86_64', userAgent: '' });
    expect(isApple()).toBe(false);
  });
});
