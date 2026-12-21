import { LibraryKindSchema } from '@ValenceContracts/schemas/Library';
import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import type { Hidden } from '@ValenceContracts/schemas/Hidden';

/**
 * The titles hidden one by one, under each kind of media the server holds — every kind a library is
 * of, in the order kinds are always shown, even with nothing of it hidden, and any other a hidden
 * title still names — so each kind can be gone through on its own. A title whose kind is not known,
 * as from a server too old to say it, goes under the first kind shown. A whole library hidden is not
 * among them.
 *
 * @param libraries - The libraries the server holds.
 * @param hidden - What was hidden.
 * @returns Each kind with its hidden titles, most recently hidden first.
 */
const hiddenByKind = (
  libraries: readonly { kind: LibraryKind }[],
  hidden: readonly Hidden[],
): { kind: LibraryKind; hidden: Hidden[] }[] => {
  const titles = hidden.flatMap((entry) =>
    entry.kind === 'library'
      ? []
      : [{ entry, kind: LibraryKindSchema.safeParse(entry.libraryKind).data ?? null }],
  );
  const shown = LibraryKindSchema.options.filter(
    (kind) =>
      libraries.some((library) => library.kind === kind) ||
      titles.some((title) => title.kind === kind),
  );
  const fallback = shown[0] ?? LibraryKindSchema.enum.movies;
  const kinds = shown.length === 0 && titles.length > 0 ? [fallback] : shown;

  return kinds.map((kind) => ({
    kind,
    hidden: titles.filter((title) => (title.kind ?? fallback) === kind).map(({ entry }) => entry),
  }));
};

export { hiddenByKind };
