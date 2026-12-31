import { describe, expect, it } from "vitest";
import { isSameBookAsked } from "@ValenceRequests/mediaRequests/isSameBookAsked";

describe("isSameBookAsked", () => {
  it("takes the same Open Library work for the same book", () => {
    expect(isSameBookAsked({ openLibraryId: 7, asin: null }, { openLibraryId: 7 })).toBe(true);
  });

  it("takes the same Audible recording for the same book", () => {
    expect(
      isSameBookAsked({ openLibraryId: null, asin: "B08G9PRS1K" }, { asin: "B08G9PRS1K" }),
    ).toBe(true);
  });

  it("tells two Audible recordings apart", () => {
    expect(
      isSameBookAsked({ openLibraryId: null, asin: "B08G9PRS1K" }, { asin: "B00B5HZGUG" }),
    ).toBe(false);
  });

  it("does not take two books that both lack an id for the same one", () => {
    expect(isSameBookAsked({ openLibraryId: null, asin: null }, { openLibraryId: null })).toBe(
      false,
    );
  });

  it("does not take a book asked by Audible for one asked by Open Library", () => {
    expect(isSameBookAsked({ openLibraryId: 7, asin: null }, { asin: "B08G9PRS1K" })).toBe(false);
  });
});
