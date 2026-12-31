import { describe, expect, it } from "vitest";
import { imageTypeFor } from "@ValenceServer/books/imageTypeFor";

describe("imageTypeFor", () => {
  it("reads a drawing", () => {
    expect(imageTypeFor("page.png")).toBe("image/png");
  });

  it("does not mind how the name was capitalised", () => {
    expect(imageTypeFor("PAGE.PNG")).toBe("image/png");
  });

  it("says nothing about a listing of contents, which is not a page", () => {
    expect(imageTypeFor("ComicInfo.xml")).toBeNull();
  });

  it("says nothing about a name with no extension at all", () => {
    expect(imageTypeFor("README")).toBeNull();
  });
});
