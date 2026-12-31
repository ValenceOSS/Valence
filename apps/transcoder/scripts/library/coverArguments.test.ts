import { describe, expect, it } from "vitest";
import { coverArguments } from "@ValenceTranscoder/library/coverArguments";

const sourceOf = (args: string[]): string => args[args.indexOf("-i") + 1] ?? "";

describe("coverArguments", () => {
  it("makes an album square and a book taller than wide", () => {
    expect(sourceOf(coverArguments("000000", "album", "/a.jpg"))).toContain("s=600x600");
    expect(sourceOf(coverArguments("000000", "book", "/b.jpg"))).toContain("s=600x900");
  });
});
