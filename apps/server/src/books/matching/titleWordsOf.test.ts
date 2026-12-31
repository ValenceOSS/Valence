import { describe, expect, it } from "vitest";
import { titleWordsOf } from "@ValenceServer/books/matching/titleWordsOf";

describe("titleWordsOf", () => {
  it("reads a title off a shop and off a file the same", () => {
    expect(titleWordsOf("The Long Way Home: A Novel")).toBe("long way home");
    expect(titleWordsOf("01 - The Long Way Home (Unabridged)")).toBe("long way home");
  });

  it("drops a book number and edition notes", () => {
    expect(titleWordsOf("Sky Road, Book 3")).toBe("sky road");
    expect(titleWordsOf("Sky Road Unabridged Edition")).toBe("sky road");
  });

  it("keeps accented letters as their plain ones", () => {
    expect(titleWordsOf("Café Noir")).toBe("cafe noir");
  });
});
