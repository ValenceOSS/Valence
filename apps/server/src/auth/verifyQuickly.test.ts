import { describe, expect, it } from 'vitest';
import { hashQuickly } from './hashQuickly';
import { verifyQuickly } from './verifyQuickly';

describe('verifyQuickly', () => {
  it('accepts the password that was hashed', async () => {
    const hash = await hashQuickly('a-long-enough-password');

    expect(await verifyQuickly({ hash, password: 'a-long-enough-password' })).toBe(true);
  });

  it('refuses any other password', async () => {
    const hash = await hashQuickly('a-long-enough-password');

    expect(await verifyQuickly({ hash, password: 'a-wrong-password' })).toBe(false);
  });
});
