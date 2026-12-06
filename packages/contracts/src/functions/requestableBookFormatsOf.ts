import { bookFormatsHeldBy } from '@ValenceContracts/functions/bookFormatsHeldBy';
import type { Library } from '@ValenceContracts/schemas/Library';
import { BOOK_FORMATS } from '@ValenceContracts/schemas/MediaRequest';
import type { BookFormat } from '@ValenceContracts/schemas/MediaRequest';

/**
 * The formats of a book that can be asked for on a server: those a library holding them takes
 * requests for, so a server whose only book library is for audiobooks offers only the audiobook.
 *
 * @param libraries - The server's libraries.
 * @returns The formats, in the order they are offered.
 */
const requestableBookFormatsOf = (
  libraries: readonly Pick<Library, 'kind' | 'takesRequests'>[],
): BookFormat[] =>
  BOOK_FORMATS.filter((format) =>
    libraries.some(
      (library) => library.takesRequests && bookFormatsHeldBy(library.kind).includes(format),
    ),
  );

export { requestableBookFormatsOf };
