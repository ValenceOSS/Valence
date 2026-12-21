import { describe, expect, it } from 'vitest';
import { runtimeText } from '@ValenceLabs/screens/media/runtimeText';

describe('runtimeText', () => {
  it('says a clock in hours and minutes', () => {
    expect(runtimeText('2:49:03')).toBe('2h 49m');
  });

  it('leaves anything else as written', () => {
    expect(runtimeText('49:03')).toBe('49:03');
  });
});
