import { BookOpen, Film, Headphones, MusicNote, Sparkles, Tv } from '@keyline-icons/react-native';
import { libraryGlyphOf } from '@ValenceNative/library/libraryGlyphOf';

describe('libraryGlyphOf', () => {
  it.each([
    ['movies', Film],
    ['shows', Tv],
    ['anime', Sparkles],
    ['music', MusicNote],
    ['books', BookOpen],
    ['audiobooks', Headphones],
  ] as const)('draws a library of %s with its own glyph', (kind, glyph) => {
    expect(libraryGlyphOf(kind)).toBe(glyph);
  });

  it('draws a library whose kind is not known as one of films', () => {
    expect(libraryGlyphOf(undefined)).toBe(Film);
  });
});
