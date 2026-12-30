import { Film } from "@keyline-icons/react-native";
import { libraryGlyphOf } from "@ValenceNative/library/libraryGlyphOf";

describe("libraryGlyphOf", () => {
  it("draws a library whose kind is not known as one of films", () => {
    expect(libraryGlyphOf(undefined)).toBe(Film);
  });
});
