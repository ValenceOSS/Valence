import type { UnreadableFile } from '@ValenceContracts/schemas/LibraryHealth';
import { pathInLibrary } from '@ValenceScreens/components/AdminArea/pathInLibrary';

/**
 * What to call something a scan could not read, the way the list would have named it had it been
 * read: a folder by its own name, a file by the folder it sits in, and a file sitting in the library
 * itself by its name without the extension.
 *
 * @param file - What could not be read.
 * @param libraryPath - Where its library is.
 * @returns The name.
 */
const nameOfUnreadable = (file: UnreadableFile, libraryPath: string | null): string => {
  const inside = pathInLibrary(file.path, libraryPath).split(/[\\/]/);
  const last = inside.at(-1) ?? file.path;

  if (file.isFolder) {
    return last;
  }

  return inside.length > 1 ? (inside.at(-2) ?? last) : last.replace(/\.[^.]+$/, '');
};

export { nameOfUnreadable };
