import { describe, expect, it } from "vitest";
import { createBookMatcher } from "@ValenceServer/books/discover/createBookMatcher";

describe("createBookMatcher", () => {
  const find = createBookMatcher([
    { title: "Mistborn: The Final Empire", author: "Brandon Sanderson", value: "book-1" },
    { title: "The Well of Ascension", author: "Brandon Sanderson", value: "book-2" },
    { title: "Dune", author: "Frank Herbert", value: "book-3" },
  ]);

  it("finds a known book however a shop titles it", () => {
    expect(find("Mistborn", "Sanderson")).toBe("book-1");
    expect(find("The Well of Ascension", "B. Sanderson")).toBe("book-2");
  });

  it("finds nothing by another author or of another title", () => {
    expect(find("Dune", "Brian Herbert-Anderson")).toBeUndefined();
    expect(find("Children of Dune", "Frank Herbert")).toBeUndefined();
  });

  it("finds nothing where there is nobody to look among", () => {
    expect(createBookMatcher([])("Dune", "Frank Herbert")).toBeUndefined();
  });
});
