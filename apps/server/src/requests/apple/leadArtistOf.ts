const PARTS = /\s*(?:,|&|\bfeat\.?|\bft\.?|\bfeaturing\b|\bwith\b|\bx\b)\s*/iu;

/**
 * A name as Apple writes it into the address of an artist's page: lower-case, without accents, and
 * with everything but letters and digits run together into single dashes.
 *
 * @param name - The name.
 * @returns It as an address writes it.
 */
const asSlug = (name: string): string =>
  name
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/gu, '');

/**
 * The one artist a song's credit leads with, which is who Apple files it under: the shortest
 * beginning of the credit whose name matches the address of that artist's page, so "Sam Fender &
 * Olivia Dean" is Sam Fender while "Simon & Garfunkel" stays whole; or, where none matches, the
 * credit up to its first comma.
 *
 * @param credit - Who the song is by, as Apple credits it.
 * @param slug - The lead artist's name as the address of their page writes it, if known.
 * @returns The lead artist's name.
 */
const leadArtistOf = (credit: string, slug: string | null): string => {
  const parts = credit.split(PARTS);
  const joints = [...credit.matchAll(new RegExp(PARTS.source, 'giu'))];

  if (slug !== null) {
    for (let count = 1; count <= parts.length; count += 1) {
      const end =
        count === parts.length ? credit.length : (joints[count - 1]?.index ?? credit.length);
      const named = credit.slice(0, end).trim();

      if (asSlug(named) === slug) {
        return named;
      }
    }
  }

  return credit.split(',')[0]?.trim() ?? credit;
};

export { leadArtistOf };
