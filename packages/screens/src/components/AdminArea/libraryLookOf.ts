import { Book as BookIcon } from '@keyline-icons/react/fill';
import { LIBRARY_KIND_NAMES } from '@ValenceScreens/components/AdminArea/LIBRARY_KIND_NAMES';
import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import { say } from '@ValenceI18n/say';

/**
 * How a library is drawn — its icon and the colour it is known by — from its kind, except that a
 * library of books added as manga has a look of its own, so it is not mistaken for the other books.
 *
 * @param kind - The kind of library.
 * @param flavour - The name of the type it was added as, where it was given one.
 * @returns Its label, icon and colour.
 */
const libraryLookOf = (
  kind: LibraryKind,
  flavour: string | null | undefined,
): { label: string; icon: Glyph; colour: string } =>
  kind === 'books' && flavour === say('screens.addLibraryDialog.libraryPresets.manga')
    ? { label: flavour, icon: BookIcon, colour: 'var(--color-outbound)' }
    : LIBRARY_KIND_NAMES[kind];

export { libraryLookOf };
