import { describe, expect, it } from "vitest";
import { firstBookFormatsOf } from "@ValenceClient/requests/firstBookFormatsOf";

describe("firstBookFormatsOf", () => {
  it("starts on the ebook where it can be fetched", () => {
    expect(firstBookFormatsOf(["ebook", "audiobook"])).toEqual(["ebook"]);
  });

  it("starts on the audiobook where only it can be fetched", () => {
    expect(firstBookFormatsOf(["audiobook"])).toEqual(["audiobook"]);
  });

  it("starts on the ebook while nothing is known", () => {
    expect(firstBookFormatsOf([])).toEqual(["ebook"]);
  });
});
