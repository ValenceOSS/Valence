import { libraryKindsFor } from '@ValenceContracts/functions/libraryKindsFor';
import { MEDIA_REQUEST_KINDS } from '@ValenceContracts/schemas/MediaRequest';
import type { Library } from '@ValenceContracts/schemas/Library';
import type { MediaRequestKind } from '@ValenceContracts/schemas/MediaRequest';

/**
 * The kinds of title that can be asked for on a server: each one a library of its kind takes
 * requests for, films for a films library, artists and albums for a music library, and so on. An
 * anime library takes series and films, since anime of either kind is filed there. A song is left
 * out, since whether one can be fetched on its own rests on more than the libraries.
 *
 * @param libraries - The server's libraries.
 * @returns The kinds, in the order kinds are listed.
 */
const requestableKindsOf = (
  libraries: readonly Pick<Library, 'kind' | 'takesRequests'>[],
): MediaRequestKind[] =>
  MEDIA_REQUEST_KINDS.filter(
    (kind) =>
      kind !== 'song' &&
      libraries.some(
        (library) => libraryKindsFor(kind, true).includes(library.kind) && library.takesRequests,
      ),
  );

export { requestableKindsOf };
