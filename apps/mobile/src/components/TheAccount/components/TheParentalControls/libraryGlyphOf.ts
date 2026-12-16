import { BookOpen, Film, Headphones, MusicNote, Sparkles, Tv } from '@keyline-icons/react-native';
import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import type { AGlyph } from '@ValenceMobile/components/Icon/Icon.types';

const GLYPHS: Readonly<Record<LibraryKind, AGlyph>> = {
  movies: Film,
  shows: Tv,
  anime: Sparkles,
  music: MusicNote,
  books: BookOpen,
  audiobooks: Headphones,
};

/**
 * The glyph a library is drawn with, by what it holds, as the web draws it.
 *
 * @param kind - What the library holds, where it is known.
 * @returns Its glyph, or a film's where it is not known.
 */
const libraryGlyphOf = (kind: LibraryKind | undefined): AGlyph =>
  kind === undefined ? Film : GLYPHS[kind];

export { libraryGlyphOf };
