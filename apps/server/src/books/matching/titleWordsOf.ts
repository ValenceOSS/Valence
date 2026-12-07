/**
 * Brings an audiobook's title down to the words that name the book, so the same book read off a
 * file's tags and off a shop's listing reads the same: no subtitle after a colon or in brackets, no
 * "Unabridged" or edition note, no "Book 3" or leading track number, no leading "The", and no
 * accents, capitals or punctuation.
 *
 * @param title - The title, however it was written.
 * @returns Its words, joined by single spaces.
 */
const titleWordsOf = (title: string): string =>
  (title.split(/[:([]/u)[0] ?? '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/&/gu, ' and ')
    .replace(/\b(unabridged|abridged|dramati[sz]ed|audiobook|edition)\b/gu, ' ')
    .replace(/\b(book|volume|vol|part)\s*\d+\b/gu, ' ')
    .replace(/^\s*\d+\s*[-.)]\s*/u, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/^(the|a|an) /u, '');

export { titleWordsOf };
