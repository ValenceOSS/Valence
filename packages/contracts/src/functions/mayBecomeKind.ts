import { isBookKind } from "@ValenceContracts/functions/isBookKind";
import { isEpisodicKind } from "@ValenceContracts/functions/isEpisodicKind";
import type { LibraryKind } from "@ValenceContracts/schemas/Library";

/**
 * Whether a library of one kind can be changed to another without being scanned afresh: series and
 * anime are read the same way, and so are books and audiobooks.
 *
 * @param from - What it holds now.
 * @param to - What it would hold.
 * @returns Whether it can be changed.
 */
const mayBecomeKind = (from: LibraryKind, to: LibraryKind): boolean =>
  (isEpisodicKind(from) && isEpisodicKind(to)) || (isBookKind(from) && isBookKind(to));

export { mayBecomeKind };
