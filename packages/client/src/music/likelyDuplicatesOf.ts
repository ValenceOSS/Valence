const COMMON_WORDS = new Set(['the', 'and', 'of', 'a', 'an', 'band', 'feat', 'ft', 'with']);

const MOST_SUGGESTED = 12;

/**
 * Splits a name into the words it is compared by: lower-case, without accents or punctuation.
 *
 * @param name - The name.
 * @returns Its words.
 */
const wordsOf = (name: string): string[] =>
  name
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word !== '');

/**
 * How many single letters must change to turn one word into another.
 *
 * @param one - A word.
 * @param other - Another.
 * @returns The distance between them.
 */
const distanceBetween = (one: string, other: string): number => {
  let previous = Array.from({ length: other.length + 1 }, (_, at) => at);

  for (const [row, letter] of [...one].entries()) {
    const current = [row + 1];

    for (const [column, theirs] of [...other].entries()) {
      current.push(
        Math.min(
          (previous[column + 1] ?? 0) + 1,
          (current[column] ?? 0) + 1,
          (previous[column] ?? 0) + (letter === theirs ? 0 : 1),
        ),
      );
    }

    previous = current;
  }

  return previous[other.length] ?? 0;
};

/**
 * How alike two artist names are, from 0 for nothing in common to 1 for the same name written
 * differently: one name held whole inside the other, a spelling a letter or two apart, or a
 * distinctive word they share.
 *
 * @param one - A name.
 * @param other - Another.
 * @returns How alike they are.
 */
const likenessOf = (one: string, other: string): number => {
  const ownWords = wordsOf(one);
  const theirWords = wordsOf(other);
  const own = ownWords.join('');
  const theirs = theirWords.join('');

  if (own === '' || theirs === '') {
    return 0;
  }

  if (own === theirs) {
    return 1;
  }

  const shorter = own.length < theirs.length ? own : theirs;
  const longer = shorter === own ? theirs : own;
  const spelling = 1 - distanceBetween(own, theirs) / longer.length;
  const held = shorter.length >= 3 && longer.includes(shorter) ? 0.85 : 0;
  const distinctive = new Set(
    ownWords.filter((word) => word.length >= 4 && !COMMON_WORDS.has(word)),
  );
  const shared = theirWords.some((word) => distinctive.has(word)) ? 0.6 : 0;

  return Math.max(spelling >= 0.75 ? spelling : 0, held, shared);
};

/**
 * The artists most likely to be another name for one, most alike first, for an administrator
 * merging artists to start from before typing anything.
 *
 * @param name - The artist's own name.
 * @param others - The other artists.
 * @param nameOf - Reads an artist's name.
 * @returns At most a dozen of the others, each alike enough to be worth asking about.
 */
const likelyDuplicatesOf = <Artist>(
  name: string,
  others: readonly Artist[],
  nameOf: (artist: Artist) => string,
): Artist[] =>
  others
    .map((artist) => ({ artist, likeness: likenessOf(name, nameOf(artist)) }))
    .filter((scored) => scored.likeness > 0)
    .sort((one, other) => other.likeness - one.likeness)
    .slice(0, MOST_SUGGESTED)
    .map((scored) => scored.artist);

export { likelyDuplicatesOf };
