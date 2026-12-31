import { describe, expect, it } from "vitest";
import { libraryOrderFor } from "@ValenceContracts/functions/libraryOrderFor";
import type { LibraryKind } from "@ValenceContracts/schemas/Library";
import type { BookFormat } from "@ValenceContracts/schemas/MediaRequest";

const BOOKS: LibraryKind[] = ["books", "audiobooks"];

/**
 * Puts kinds of library in the order a request would try them.
 *
 * @param found - The kinds, in any order.
 * @param kinds - The kinds that could take it, the preferred first.
 * @param bookFormats - The formats of a book asked for.
 * @returns The kinds, the best first.
 */
const ordered = (
  found: LibraryKind[],
  kinds: LibraryKind[],
  bookFormats: BookFormat[],
): LibraryKind[] => found.toSorted(libraryOrderFor(kinds, bookFormats));

describe("libraryOrderFor", () => {
  it("files an audiobook into an audiobooks library before the books", () => {
    expect(ordered(["books", "audiobooks"], BOOKS, ["audiobook"])).toEqual(["audiobooks", "books"]);
  });

  it("files an ebook, or both formats, among the books", () => {
    expect(ordered(["audiobooks", "books"], BOOKS, ["ebook"])).toEqual(["books", "audiobooks"]);
    expect(ordered(["audiobooks", "books"], BOOKS, ["ebook", "audiobook"])).toEqual([
      "books",
      "audiobooks",
    ]);
  });

  it("keeps the preferred order where no book is asked for, anime first", () => {
    expect(ordered(["movies", "anime"], ["anime", "movies"], ["ebook"])).toEqual([
      "anime",
      "movies",
    ]);
  });
});
