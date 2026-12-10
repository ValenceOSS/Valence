import { describe, expect, it } from 'vitest';
import { appleNameKey } from './appleNameKey';

describe('appleNameKey', () => {
  it('reads every kind of dash as a hyphen', () => {
    expect(appleNameKey('alt‐J')).toBe(appleNameKey('alt-J'));
    expect(appleNameKey('Jay–Z')).toBe(appleNameKey('Jay-Z'));
  });

  it('compares names as the library does otherwise', () => {
    expect(appleNameKey('Beyoncé')).toBe(appleNameKey('beyonce '));
  });
});
