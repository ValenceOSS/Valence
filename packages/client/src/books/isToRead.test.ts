import { describe, expect, it } from "vitest";
import { isToRead } from "@ValenceClient/books/isToRead";

describe("isToRead", () => {
  it("is true of a book with pages, and of an audiobook that has its text beside it", () => {
    expect(isToRead({ layout: "fixed", hasText: false })).toBe(true);
    expect(isToRead({ layout: "audio", hasText: true })).toBe(true);
    expect(isToRead({ layout: "audio", hasText: false })).toBe(false);
  });
});
