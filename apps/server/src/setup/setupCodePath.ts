import { dirname, join } from 'node:path';

/**
 * Where a server nobody has an account on keeps its setup code, for the `setup-code` command
 * to read. It is beside the profile pictures' folder rather than in it, since the pictures in that
 * folder are served.
 *
 * @param profileImageDir - The folder profile pictures are kept in.
 * @returns The file's path.
 */
const setupCodePath = (profileImageDir: string): string =>
  join(dirname(profileImageDir), 'setup-code');

export { setupCodePath };
