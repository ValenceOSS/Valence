import { describe, expect, it } from "vitest";
import { requestableBookFormatsOf } from "@ValenceContracts/functions/requestableBookFormatsOf";

describe("requestableBookFormatsOf", () => {
  it("offers both formats where a books library takes requests", () => {
    expect(
      requestableBookFormatsOf([
        { kind: "books", takesRequests: true },
        { kind: "audiobooks", takesRequests: true },
      ]),
    ).toEqual(["ebook", "audiobook"]);
  });

  it("offers only the audiobook where the only book library is for audiobooks", () => {
    expect(
      requestableBookFormatsOf([
        { kind: "audiobooks", takesRequests: true },
        { kind: "books", takesRequests: false },
      ]),
    ).toEqual(["audiobook"]);
  });

  it("offers none where no book library takes requests", () => {
    expect(requestableBookFormatsOf([{ kind: "movies", takesRequests: true }])).toEqual([]);
  });
});
