import { stat } from 'node:fs/promises';
import { saying } from '@ValenceI18n/saying';
import type { Said } from '@ValenceI18n/SaidSchema';
import { accessProblemOf } from './accessProblemOf';
import { folderProblemOf } from './folderProblemOf';

/**
 * Says why a scan's walk could not look into a place: a folder this server may not open, which
 * hides everything in it, or the odd file it could not even look at.
 *
 * @param path - The folder or file.
 * @returns Why it was not read.
 */
const problemOfUnreadablePath = async (path: string): Promise<Said> => {
  const isFolder = await stat(path).then(
    (details) => details.isDirectory(),
    () => true,
  );

  return isFolder
    ? folderProblemOf(path)
    : ((await accessProblemOf(path)) ?? saying('server.library.unreadable.isGone'));
};

export { problemOfUnreadablePath };
