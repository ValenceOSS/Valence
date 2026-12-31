import { describe, expect, it } from "vitest";
import { isWrittenWithoutSpaces } from "@ValenceCore/functions/isWrittenWithoutSpaces";

describe("isWrittenWithoutSpaces", () => {
  it("knows the scripts that put no spaces between words", () => {
    expect(isWrittenWithoutSpaces("進撃の巨人")).toBe(true);
    expect(isWrittenWithoutSpaces("ดาบพิฆาตอสูร")).toBe(true);
  });

  it("leaves the ones that do", () => {
    expect(isWrittenWithoutSpaces("the night agent")).toBe(false);
    expect(isWrittenWithoutSpaces("기생충")).toBe(false);
  });
});
