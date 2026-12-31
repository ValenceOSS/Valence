import { describe, expect, it } from "vitest";
import { libraryKindsFor } from "@ValenceContracts/functions/libraryKindsFor";

describe("libraryKindsFor", () => {
  it("files anime into an anime library first, then among the shows or films", () => {
    expect(libraryKindsFor("series", true)).toEqual(["anime", "shows"]);
    expect(libraryKindsFor("film", true)).toEqual(["anime", "movies"]);
  });

  it("files anything else into the one kind that holds it", () => {
    expect(libraryKindsFor("series", false)).toEqual(["shows"]);
    expect(libraryKindsFor("film", false)).toEqual(["movies"]);
  });

  it("files a book or a book series among the books, and otherwise into an audiobooks library", () => {
    expect(libraryKindsFor("book", false)).toEqual(["books", "audiobooks"]);
    expect(libraryKindsFor("bookSeries", true)).toEqual(["books", "audiobooks"]);
  });
});
