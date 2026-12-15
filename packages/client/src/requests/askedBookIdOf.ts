import { asinOfBookId } from '@ValenceContracts/functions/asinOfBookId';

/**
 * The id a book is asked for by: its Audible id where it was listed from Audible, or else its Open
 * Library number.
 *
 * @param id - The id the book is listed under.
 * @returns The id, under the name a request takes it by.
 */
const askedBookIdOf = (id: string): { asin: string } | { openLibraryId: number } => {
  const asin = asinOfBookId(id);

  return asin === null ? { openLibraryId: Number(id) } : { asin };
};

export { askedBookIdOf };
