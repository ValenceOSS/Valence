import { BookOpen, Film, Headphones, MusicNote, Sparkles, Tv } from '@keyline-icons/react-native';
import type { LibraryKind } from '@ValenceContracts/schemas/Library';

const GLYPHS: Readonly<Record<LibraryKind, typeof Film>> = {
  movies: Film,
  shows: Tv,
  anime: Sparkles,
  music: MusicNote,
  books: BookOpen,
  audiobooks: Headphones,
};

/**
 * The glyph a library is drawn with, by what it holds, as the web draws it, on the phone and the
 * television alike.
 *
 * @param kind - What the library holds, where it is known.
 * @returns Its glyph, or a film's where it is not known.
 */
const libraryGlyphOf = (kind: LibraryKind | undefined): typeof Film =>
  kind === undefined ? Film : GLYPHS[kind];

export { libraryGlyphOf };
