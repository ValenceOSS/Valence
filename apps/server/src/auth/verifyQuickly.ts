import { hashQuickly } from "@ValenceServer/auth/hashQuickly";

/**
 * Checks a password against a hash made by hashQuickly.
 *
 * @param attempt - The hash kept, and the password given.
 * @returns Whether the password is the one hashed.
 */
const verifyQuickly = async ({ hash, password }: { hash: string; password: string }) =>
  hash === (await hashQuickly(password));

export { verifyQuickly };
