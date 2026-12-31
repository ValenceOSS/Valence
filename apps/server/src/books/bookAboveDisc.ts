import { basename, dirname } from "node:path";
import { discOfFolder } from "@ValenceServer/books/discOfFolder";

/**
 * The folder a file's book lives in where the file sits in a folder named for a disc, which is part
 * of the book in the folder above it.
 *
 * @param path - The file.
 * @returns The folder above its disc folder, or null where it is not in one.
 */
const bookAboveDisc = (path: string): string | null => {
  const folder = dirname(path);

  return discOfFolder(basename(folder)) === null ? null : dirname(folder);
};

export { bookAboveDisc };
