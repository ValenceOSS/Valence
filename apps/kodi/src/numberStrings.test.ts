import { describe, expect, it } from "vitest";
import { FIRST_STRING_NUMBER } from "@ValenceKodi/FIRST_STRING_NUMBER";
import { numberStrings } from "@ValenceKodi/numberStrings";

describe("numberStrings", () => {
  it("numbers each handler once, in order, from where an add-on’s own strings start", () => {
    expect([...numberStrings(["kodi.b", "common.a", "kodi.b"])]).toEqual([
      ["common.a", FIRST_STRING_NUMBER],
      ["kodi.b", FIRST_STRING_NUMBER + 1],
    ]);
  });
});
