import { afterEach, describe, expect, it, vi } from 'vitest';
import { ariaShortcut } from './ariaShortcut';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ariaShortcut', () => {
  it('names the command key Meta on Apple devices', () => {
    vi.stubGlobal('navigator', { platform: 'MacIntel', userAgent: '' });
    expect(ariaShortcut('⌘⇧S')).toBe('Meta+Shift+S');
  });

  it('names it Control elsewhere', () => {
    vi.stubGlobal('navigator', { platform: 'Win32', userAgent: '' });
    expect(ariaShortcut('⌘⌫')).toBe('Control+Backspace');
  });
});
