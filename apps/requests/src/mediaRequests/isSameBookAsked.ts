type BookIds = { openLibraryId?: number | null | undefined; asin?: string | null | undefined };

/**
 * Whether a book already asked for is the one being asked for again: the same Open Library work,
 * or the same Audible recording, whichever of the two each was asked by.
 *
 * @param kept - The book already asked for.
 * @param asked - The book being asked for.
 * @returns Whether they are the same.
 */
const isSameBookAsked = (kept: BookIds, asked: BookIds): boolean =>
  ((kept.openLibraryId ?? null) !== null && kept.openLibraryId === asked.openLibraryId) ||
  ((kept.asin ?? null) !== null && kept.asin === asked.asin);

export { isSameBookAsked };
