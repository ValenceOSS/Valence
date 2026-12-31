import { describe, expect, it } from "vitest";
import { booksAnsweringSearch } from "@ValenceServer/books/booksAnsweringSearch";

const BOOKS = [
  {
    id: "children",
    title: "Children of Dune",
    authors: ["Frank Herbert"],
    narrators: ["Scott Brick"],
  },
  { id: "dune", title: "Dune", authors: ["Frank Herbert"], narrators: ["Scott Brick"] },
  {
    id: "mistborn",
    title: "Mistborn",
    subtitle: "The Final Empire",
    seriesName: "Mistborn",
    authors: ["Brandon Sanderson"],
    narrators: ["Michael Kramer"],
  },
  {
    id: "hail-mary",
    title: "Project Hail Mary",
    authors: ["Andy Weir"],
    narrators: ["Ray Porter"],
    overview: "A lone astronaut must save the earth from disaster.",
  },
];

describe("booksAnsweringSearch", () => {
  it("puts the book whose title is what was typed first", () => {
    expect(booksAnsweringSearch(BOOKS, "dune", 10)).toEqual(["dune", "children"]);
  });

  it("finds an audiobook by who reads it", () => {
    expect(booksAnsweringSearch(BOOKS, "michael kramer", 10)).toEqual(["mistborn"]);
  });

  it("finds a book through a typo and a half-typed word", () => {
    expect(booksAnsweringSearch(BOOKS, "mistbron", 10)).toEqual(["mistborn"]);
    expect(booksAnsweringSearch(BOOKS, "project ha", 10)).toEqual(["hail-mary"]);
  });

  it("finds a book by its subtitle, and by its author and title together", () => {
    expect(booksAnsweringSearch(BOOKS, "final empire", 10)).toEqual(["mistborn"]);
    expect(booksAnsweringSearch(BOOKS, "weir hail mary", 10)).toEqual(["hail-mary"]);
  });

  it("finds a book by the words of what it is about, last", () => {
    expect(booksAnsweringSearch(BOOKS, "lone astronaut", 10)).toEqual(["hail-mary"]);
  });

  it("answers with no more than it is asked for", () => {
    expect(booksAnsweringSearch(BOOKS, "herbert", 1)).toEqual(["children"]);
  });

  it("finds nothing that does not answer", () => {
    expect(booksAnsweringSearch(BOOKS, "foundation", 10)).toEqual([]);
  });
});
