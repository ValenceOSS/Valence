/**
 * Which catalogue a book was matched to, from the id it keeps for it, such as `audible:B08GB2RLKM`.
 *
 * @param externalId - The kept id, or nothing.
 * @returns The catalogue, or nothing for a book matched to none.
 */
const matchSourceOf = (
  externalId: string | null,
): 'audible' | 'hardcover' | 'openlibrary' | null =>
  externalId?.startsWith('audible:') === true
    ? 'audible'
    : externalId?.startsWith('hardcover:') === true
      ? 'hardcover'
      : externalId?.startsWith('openlibrary:') === true
        ? 'openlibrary'
        : null;

export { matchSourceOf };
