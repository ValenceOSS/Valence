import { readdir } from 'node:fs/promises';
import { saying } from '@ValenceI18n/saying';
import type { Said } from '@ValenceI18n/SaidSchema';
import { notAllowedTo } from './notAllowedTo';

/**
 * Says why a scan could not look inside a folder, trying it once more to find out: this server is
 * not allowed to open it, it has gone, or it opens and was only too deep to walk into.
 *
 * @param path - The folder.
 * @returns Why nothing in it was read.
 */
const folderProblemOf = async (path: string): Promise<Said> => {
  const code = await readdir(path).then(
    () => null,
    (error: NodeJS.ErrnoException) => error.code ?? error.message,
  );

  if (code === null) {
    return saying('server.library.unreadable.folderTooDeep');
  }

  if (code === 'EACCES' || code === 'EPERM') {
    return notAllowedTo('folder');
  }

  return code === 'ENOENT'
    ? saying('server.library.unreadable.folderIsGone')
    : saying('server.library.unreadable.folderFailed', { detail: code });
};

export { folderProblemOf };
