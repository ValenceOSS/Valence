import { describe, expect, it } from "vitest";
import { askedBookIdOf } from "@ValenceClient/requests/askedBookIdOf";

describe("askedBookIdOf", () => {
  it("asks for a book listed from Audible by its Audible id", () => {
    expect(askedBookIdOf("asin:B08G9PRS1K")).toEqual({ asin: "B08G9PRS1K" });
  });

  it("asks for any other book by its Open Library number", () => {
    expect(askedBookIdOf("21277329")).toEqual({ openLibraryId: 21_277_329 });
  });
});
