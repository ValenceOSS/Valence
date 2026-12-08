const DISC = /^(?:cd|dis[ck])[\s._-]*(\d{1,3})$/iu;

/**
 * Which disc of a book a folder holds, where it is named for one, as a book ripped from CDs is
 * kept: `CD1`, `CD 2`, `Disc 3` or `Disk 4`, the names Audiobookshelf also takes for a disc.
 *
 * @param name - The folder's own name.
 * @returns The disc's number, or null where the folder is not named for a disc.
 */
const discOfFolder = (name: string): number | null => {
  const found = DISC.exec(name.trim())?.[1];

  return found === undefined ? null : Number(found);
};

export { discOfFolder };
