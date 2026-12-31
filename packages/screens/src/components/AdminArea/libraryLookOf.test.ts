import { describe, expect, it } from "vitest";
import { LIBRARY_KIND_NAMES } from "@ValenceScreens/components/AdminArea/LIBRARY_KIND_NAMES";
import { libraryLookOf } from "@ValenceScreens/components/AdminArea/libraryLookOf";

describe("libraryLookOf", () => {
  it("gives a library of books added as manga a colour of its own", () => {
    const manga = libraryLookOf("books", "Manga");

    expect(manga.colour).toBe("var(--color-outbound)");
    expect(manga.colour).not.toBe(LIBRARY_KIND_NAMES.books.colour);
    expect(manga.icon).not.toBe(LIBRARY_KIND_NAMES.books.icon);
  });

  it("draws every other library as its kind", () => {
    expect(libraryLookOf("books", null)).toBe(LIBRARY_KIND_NAMES.books);
    expect(libraryLookOf("books", "Comics")).toBe(LIBRARY_KIND_NAMES.books);
    expect(libraryLookOf("audiobooks", "Manga")).toBe(LIBRARY_KIND_NAMES.audiobooks);
  });
});
