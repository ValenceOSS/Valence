import { describe, expect, it } from "vitest";
import { isToHear } from "@ValenceClient/books/isToHear";

describe("isToHear", () => {
  it("is true of an audiobook, and of a book that has audio beside its text", () => {
    expect(isToHear({ layout: "audio", hasAudio: false })).toBe(true);
    expect(isToHear({ layout: "reflow", hasAudio: true })).toBe(true);
    expect(isToHear({ layout: "reflow", hasAudio: false })).toBe(false);
  });
});
