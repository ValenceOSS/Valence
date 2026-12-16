import { createHash } from 'node:crypto';

/**
 * Hashes a password in microseconds rather than the tens of milliseconds a real sign-up spends, for
 * the in-memory accounts tests sign up with.
 *
 * @param password - The password.
 * @returns Its SHA-256, in hex.
 */
const hashQuickly = (password: string): Promise<string> =>
  Promise.resolve(createHash('sha256').update(password).digest('hex'));

export { hashQuickly };
