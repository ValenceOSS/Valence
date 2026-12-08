/**
 * The letters a card without artwork is marked with: the first letter of each of the first two
 * words of its title that begin with a letter or a digit.
 *
 * @param title - What the card is called.
 * @returns One or two capital letters, or nothing where no word has a letter to give.
 */
const monogramOf = (title: string): string =>
  title
    .split(/\s+/u)
    .map((word) => /[\p{L}\p{N}]/u.exec(word)?.[0] ?? '')
    .filter((letter) => letter !== '')
    .slice(0, 2)
    .join('')
    .toLocaleUpperCase();

export { monogramOf };
