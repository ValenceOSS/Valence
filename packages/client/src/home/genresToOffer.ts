/**
 * The genres a profile can keep off its home page: those its libraries hold and those it keeps off.
 *
 * @param held - The genres the libraries hold.
 * @param leftOut - The genres kept off the home page.
 * @returns The genres, in alphabetical order.
 */
const genresToOffer = (held: readonly string[], leftOut: readonly string[]): string[] =>
  [...new Set([...held, ...leftOut])].sort((one, other) => one.localeCompare(other));

export { genresToOffer };
