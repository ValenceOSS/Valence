const ASIN = /(?:^|[\s[({_-])(B0[0-9A-Z]{8}|\d{9}[\dX])(?=$|[\s\])}_-])/u;

/**
 * The Audible id an audiobook's folders name, where one does — as audiobook managers write it into a
 * folder's name, `The Martian [B00B5HZGUG]` — so a match can start from it rather than a search.
 *
 * @param path - Where the book is.
 * @returns The id, or nothing.
 */
const asinOfPath = (path: string): string | null => {
  for (const part of path.split(/[\\/]/u).toReversed()) {
    const found = ASIN.exec(part);

    if (found?.[1] !== undefined) {
      return found[1];
    }
  }

  return null;
};

export { asinOfPath };
