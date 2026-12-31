import { describe, expect, it } from "vitest";
import { withoutBranding } from "@ValenceServer/books/matching/withoutBranding";

const chapter = (title: string, startSeconds: number, endSeconds: number) => ({
  title,
  startSeconds,
  endSeconds,
});

describe("withoutBranding", () => {
  it("moves every chapter sooner, and leaves out one that was only Audible’s own words", () => {
    expect(
      withoutBranding({
        chapters: [chapter("A", 0, 104), chapter("B", 104, 204), chapter("End", 204, 209)],
        runtimeSeconds: 209,
        introSeconds: 4,
        outroSeconds: 5,
      }),
    ).toEqual({
      chapters: [chapter("A", 0, 100), chapter("B", 100, 200)],
      runtimeSeconds: 200,
      introSeconds: 0,
      outroSeconds: 0,
    });
  });
});
