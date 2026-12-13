import { isVideoKind } from '@ValenceContracts/functions/isVideoKind';
import type { Library } from '@ValenceContracts/schemas/Library';

/**
 * The libraries whose titles the films and programmes home page is drawn from, by name.
 *
 * @param libraries - Every library the viewer may see.
 * @returns Those of films and programmes, by name.
 */
const homeLibrariesOf = <Shelf extends Pick<Library, 'kind' | 'name'>>(
  libraries: readonly Shelf[],
): Shelf[] =>
  libraries
    .filter((one) => isVideoKind(one.kind))
    .sort((one, other) => one.name.localeCompare(other.name));

export { homeLibrariesOf };
