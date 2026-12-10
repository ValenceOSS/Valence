const DASHES = /[‐-―−]/gu;

const APOSTROPHES = /[‘’`´]/gu;

/**
 * Says the same name typed two ways, as a playlist and a catalogue may: ignoring case, accents,
 * spacing, and which kind of apostrophe or dash was used.
 *
 * @param name - The name.
 * @returns What the name is compared by.
 */
const nameKeyOf = (name: string): string =>
  name
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(DASHES, '-')
    .replace(APOSTROPHES, "'")
    .toLowerCase()
    .replace(/\s+/gu, ' ')
    .trim();

/**
 * Whether two names are the same name, however each was typed.
 *
 * @param one - A name.
 * @param other - Another.
 * @returns Whether they are the same.
 */
const sameName = (one: string, other: string): boolean => nameKeyOf(one) === nameKeyOf(other);

export { sameName };
