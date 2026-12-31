import { describe, expect, it } from "vitest";
import { bookAboveDisc } from "@ValenceServer/books/bookAboveDisc";

describe("bookAboveDisc", () => {
  it("gives the folder above a disc folder", () => {
    expect(bookAboveDisc("/books/Author/Title/CD2/01.mp3")).toBe("/books/Author/Title");
  });

  it("gives nothing for a file in a folder not named for a disc", () => {
    expect(bookAboveDisc("/books/Author/Title/01.mp3")).toBeNull();
  });
});
