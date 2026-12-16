import { AGE_RATED_LIBRARY_KINDS } from '@ValenceContracts/constants/AGE_RATED_LIBRARY_KINDS';
import type { LibraryKind } from '@ValenceContracts/schemas/Library';

/**
 * Whether what a library holds carries age ratings, so it can be limited to an age: films, shows and
 * anime do, while music, books and audiobooks have none. A library whose kind is not known, as one on
 * a linked server may be, is taken to.
 *
 * @param kind - What the library holds, where it is known.
 * @returns Whether it can be limited to an age.
 */
const isAgeRated = (kind: LibraryKind | undefined): boolean =>
  kind === undefined || AGE_RATED_LIBRARY_KINDS.includes(kind);

export { isAgeRated };
