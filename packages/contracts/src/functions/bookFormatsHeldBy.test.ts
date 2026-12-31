import { describe, expect, it } from "vitest";
import { bookFormatsHeldBy } from "@ValenceContracts/functions/bookFormatsHeldBy";

describe("bookFormatsHeldBy", () => {
  it("holds both formats among the books", () => {
    expect(bookFormatsHeldBy("books")).toEqual(["ebook", "audiobook"]);
  });

  it("holds only the audiobook in an audiobooks library", () => {
    expect(bookFormatsHeldBy("audiobooks")).toEqual(["audiobook"]);
  });

  it("holds no book anywhere else", () => {
    expect(bookFormatsHeldBy("movies")).toEqual([]);
  });
});
