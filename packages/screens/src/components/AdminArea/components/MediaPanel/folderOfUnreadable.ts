import type { UnreadableFile } from '@ValenceContracts/schemas/LibraryHealth';
import { folderOf } from '@ValenceCore/functions/folderOf';

/**
 * The folder to open onto something a scan could not read: a folder itself, or the one a file is in.
 *
 * @param file - What could not be read.
 * @returns The folder.
 */
const folderOfUnreadable = (file: UnreadableFile): string =>
  file.isFolder ? file.path : folderOf(file.path);

export { folderOfUnreadable };
