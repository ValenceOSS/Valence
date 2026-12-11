const GRAPHEMES = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/**
 * The letters a card without artwork is marked with: the first character of each of the first two
 * words of its title that begin with a letter or a digit, in any script. A character is taken
 * whole, with its accents and vowel signs, and a ligature such as "ﬁ" gives only its first letter.
 *
 * @param title - What the card is called.
 * @returns One or two capitals, or nothing where no word has a letter to give.
 */
const monogramOf = (title: string): string =>
  title
    .normalize('NFKC')
    .split(/\s+/u)
    .map(
      (word) =>
        Array.from(GRAPHEMES.segment(word), (part) => part.segment).find((part) =>
          /^[\p{L}\p{N}]/u.test(part),
        ) ?? '',
    )
    .filter((letter) => letter !== '')
    .slice(0, 2)
    .map((letter) => letter.toLocaleUpperCase())
    .join('');

export { monogramOf };
