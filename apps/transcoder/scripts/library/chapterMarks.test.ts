import { describe, expect, it } from "vitest";
import { chapterMarks } from "@ValenceTranscoder/library/chapterMarks";

describe("chapterMarks", () => {
  it("splits the length evenly, end to end", () => {
    const marks = chapterMarks(9, 3);

    expect(marks.match(/START=\d+/gu)).toStrictEqual(["START=0", "START=3000", "START=6000"]);
    expect(marks.match(/END=\d+/gu)).toStrictEqual(["END=3000", "END=6000", "END=9000"]);
  });
});
