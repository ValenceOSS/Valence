import { describe, expect, it } from 'vitest';
import { hashQuickly } from './hashQuickly';

describe('hashQuickly', () => {
  it('hashes the same password the same way, and different ones differently', async () => {
    expect(await hashQuickly('a-long-enough-password')).toBe(
      await hashQuickly('a-long-enough-password'),
    );
    expect(await hashQuickly('a-long-enough-password')).not.toBe(
      await hashQuickly('another-long-password'),
    );
  });

  it('never gives the password back as its hash', async () => {
    expect(await hashQuickly('a-long-enough-password')).not.toContain('a-long-enough-password');
  });
});
