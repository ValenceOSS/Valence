import { describe, expect, it } from "vitest";
import { bookFormatsFor } from "@ValenceContracts/functions/bookFormatsFor";

describe("bookFormatsFor", () => {
  it("keeps the formats asked for that the library holds", () => {
    expect(bookFormatsFor(["audiobook", "ebook"], "books")).toEqual(["ebook", "audiobook"]);
    expect(bookFormatsFor(["ebook", "audiobook"], "audiobooks")).toEqual(["audiobook"]);
  });

  it("fetches what the library holds where it holds none of the formats asked for", () => {
    expect(bookFormatsFor(["ebook"], "audiobooks")).toEqual(["audiobook"]);
  });
});
