import { foldForSearch } from '@ValenceCore/functions/foldForSearch';

const ALPHABETS = [
  [0x00c0, 0x052f],
  [0x1e00, 0x1fff],
] as const;

const FOLDED = new Map<string, string>();

for (const [first, last] of ALPHABETS) {
  for (let code = first; code <= last; code += 1) {
    const letter = String.fromCodePoint(code);
    const plain = foldForSearch(letter);

    if (/^[\p{L}\p{N}]{1,2}$/u.test(plain) && plain !== letter) {
      FOLDED.set(plain, `${FOLDED.get(plain) ?? ''}${letter}`);
    }
  }
}

/**
 * The accented and joined letters of the Latin, Greek and Cyrillic alphabets, in either case, that
 * `foldForSearch` spells as this, such as "é" for "e" and "æ" for "ae".
 *
 * @param plain - The plain letter, or pair of letters.
 * @returns The letters, one after another, or empty text where there are none.
 */
const lettersFoldingTo = (plain: string): string => FOLDED.get(plain) ?? '';

export { lettersFoldingTo };
