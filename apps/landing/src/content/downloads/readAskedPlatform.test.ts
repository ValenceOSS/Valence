import { describe, expect, it } from 'vitest';
import { readAskedPlatform } from '@ValenceLanding/content/downloads/readAskedPlatform';

describe('readAskedPlatform', () => {
  it('reads the platform an address asks for', () => {
    expect(readAskedPlatform('?for=android')).toBe('android');
    expect(readAskedPlatform('for=mac')).toBe('mac');
  });

  it('gives null for none, or one it does not know', () => {
    expect(readAskedPlatform('')).toBeNull();
    expect(readAskedPlatform('?for=amiga')).toBeNull();
  });
});
