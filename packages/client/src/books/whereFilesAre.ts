import { sayCount } from '@ValenceI18n/sayCount';

/**
 * Says where a book's files are, so a book can be told from another of the same name: the file's
 * own path where it is one file, and otherwise the folder holding them all with how many there are.
 *
 * @param files - Each file's path inside its library.
 * @returns What to say, in parts to set side by side, or none where nothing is known.
 */
const whereFilesAre = (files: readonly string[]): string[] => {
  const [only] = files;

  if (only === undefined) {
    return [];
  }

  if (files.length === 1) {
    return [only];
  }

  const folders = files.map((file) => file.split('/').slice(0, -1));
  const [first = []] = folders;
  const parted = first.findIndex((part, at) => folders.some((folder) => folder[at] !== part));
  const holding = first.slice(0, parted === -1 ? first.length : parted);
  const counted = sayCount('common.count.files', files.length);

  return holding.length === 0 ? [counted] : [holding.join('/'), counted];
};

export { whereFilesAre };
