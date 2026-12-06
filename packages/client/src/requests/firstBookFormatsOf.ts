import type { BookFormat } from '@ValenceContracts/schemas/MediaRequest';

/**
 * The formats of a book ticked before anybody chooses: the ebook where it can be fetched, and
 * otherwise the first format that can, so a server with only an audiobooks library starts on the
 * audiobook.
 *
 * @param offered - The formats that can be fetched.
 * @returns The formats to tick.
 */
const firstBookFormatsOf = (offered: readonly BookFormat[]): BookFormat[] =>
  offered.length === 0 || offered.includes('ebook') ? ['ebook'] : [offered[0] ?? 'ebook'];

export { firstBookFormatsOf };
