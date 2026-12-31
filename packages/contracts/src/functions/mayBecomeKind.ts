import { isBookKind } from "@ValenceContracts/functions/isBookKind";
import { isVideoKind } from "@ValenceContracts/functions/isVideoKind";
import type { LibraryKind } from "@ValenceContracts/schemas/Library";

/**
 * Whether a library of one kind can be changed to another: films, shows and anime read the same
 * files, and so do books and audiobooks.
 *
 * @param from - What it holds now.
 * @param to - What it would hold.
 * @returns Whether it can be changed.
 */
const mayBecomeKind = (from: LibraryKind, to: LibraryKind): boolean =>
  from === to || (isVideoKind(from) && isVideoKind(to)) || (isBookKind(from) && isBookKind(to));

export { mayBecomeKind };
