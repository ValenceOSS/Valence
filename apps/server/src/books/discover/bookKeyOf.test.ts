import { describe, expect, it } from "vitest";
import { bookKeyOf } from "@ValenceServer/books/discover/bookKeyOf";

describe("bookKeyOf", () => {
  it("keys a book by its title before any subtitle and its author’s surname", () => {
    expect(bookKeyOf("Mistborn: The Final Empire", "Brandon Sanderson")).toBe("mistborn|sanderson");
    expect(bookKeyOf("Mistborn (Book 1)", "B. Sanderson")).toBe("mistborn|sanderson");
  });

  it("ignores case, accents and punctuation", () => {
    expect(bookKeyOf("Les Misérables!", "Victor Hugo")).toBe(bookKeyOf("les miserables", "HUGO"));
  });

  it("leaves the surname empty where nobody is named", () => {
    expect(bookKeyOf("Beowulf", null)).toBe("beowulf|");
    expect(bookKeyOf("Beowulf", undefined)).toBe("beowulf|");
  });
});
