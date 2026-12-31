import { describe, expect, it } from "vitest";
import { asinOfPath } from "@ValenceServer/books/matching/asinOfPath";

describe("asinOfPath", () => {
  it("reads an Audible id from a folder, as audiobook managers name them", () => {
    expect(asinOfPath("/books/Ada Writer/Long Way Home [B08GB2RLKM]/part1.m4b")).toBe("B08GB2RLKM");
  });

  it("reads an ISBN-10 style id too", () => {
    expect(asinOfPath("/books/Long Way Home - 140885565X/part1.mp3")).toBe("140885565X");
  });

  it("finds nothing where no folder names one", () => {
    expect(asinOfPath("/books/Ada Writer/Long Way Home/part1.m4b")).toBeNull();
  });
});
