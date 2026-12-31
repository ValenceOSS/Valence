import { describe, expect, it } from "vitest";
import { isSameBook } from "@ValenceServer/books/discover/isSameBook";

describe("isSameBook", () => {
  it("matches a whole title to a part of the other either side of a colon", () => {
    expect(
      isSameBook(
        { title: "Mistborn", author: "Brandon Sanderson" },
        { title: "Mistborn: The Final Empire", author: "Sanderson" },
      ),
    ).toBe(true);
    expect(
      isSameBook(
        { title: "Mistborn: The Final Empire", author: "Brandon Sanderson" },
        { title: "The Final Empire", author: "Brandon Sanderson" },
      ),
    ).toBe(true);
  });

  it("does not match two titles that only share a series name", () => {
    expect(
      isSameBook(
        { title: "Mistborn: Secret History", author: "Brandon Sanderson" },
        { title: "Mistborn: The Final Empire", author: "Brandon Sanderson" },
      ),
    ).toBe(false);
  });

  it("needs the same author’s surname", () => {
    expect(
      isSameBook({ title: "Dune", author: "Frank Herbert" }, { title: "Dune", author: "Anon" }),
    ).toBe(false);
  });

  it("ignores what a shop adds in brackets, case and accents", () => {
    expect(
      isSameBook(
        { title: "Les Misérables (Unabridged)", author: "Victor Hugo" },
        { title: "les miserables", author: "V. Hugo" },
      ),
    ).toBe(true);
  });

  it("treats missing authors as the same as each other", () => {
    expect(
      isSameBook({ title: "Beowulf", author: null }, { title: "Beowulf", author: undefined }),
    ).toBe(true);
  });
});
