const REPLACEMENT = '�';

/**
 * Puts a name in the one form two spellings of it are compared in.
 *
 * @param name - The name.
 * @returns The name composed, trimmed and single-spaced.
 */
const tidied = (name: string): string => name.normalize('NFC').replace(/\s+/g, ' ').trim();

/**
 * Whether a name read with a replacement character is another name misread: a tag written in
 * Latin-1 where UTF-8 belongs reads "Beyoncé" as "Beyonc�", and the letter lost is always one
 * outside ASCII, since those are the only bytes the two encodings disagree on.
 *
 * @param misread - The name as it was read, with a replacement character in it.
 * @param name - A name read cleanly.
 * @returns Whether the misread name is that name, each replacement standing for the letters lost.
 */
const isMisreadOf = (misread: string, name: string): boolean => {
  if (!misread.includes(REPLACEMENT) || name.includes(REPLACEMENT)) {
    return false;
  }

  const pattern = tidied(misread)
    .split(REPLACEMENT)
    .map((piece) => piece.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('\\P{ASCII}+');

  return new RegExp(`^${pattern}$`, 'iu').test(tidied(name));
};

export { isMisreadOf, REPLACEMENT };
