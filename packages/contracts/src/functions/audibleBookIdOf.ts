import { AUDIBLE_BOOK_ID_PREFIX } from '@ValenceContracts/constants/AUDIBLE_BOOK_ID_PREFIX';

/**
 * The id a book from Audible is listed under, as its page is opened by.
 *
 * @param asin - Its Audible id.
 * @returns Such as `asin:B08G9PRS1K`.
 */
const audibleBookIdOf = (asin: string): string => `${AUDIBLE_BOOK_ID_PREFIX}${asin}`;

export { audibleBookIdOf };
