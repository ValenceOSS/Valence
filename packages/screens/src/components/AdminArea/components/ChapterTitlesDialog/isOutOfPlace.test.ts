import { describe, expect, it } from "vitest";
import { isOutOfPlace } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/isOutOfPlace";

const at = (startSeconds: number | null) => ({
  key: String(startSeconds),
  title: "",
  clock: "",
  startSeconds,
});

describe("isOutOfPlace", () => {
  it("finds a time that does not read, comes too soon or falls after the end", () => {
    const drafts = [at(0), at(null), at(30), at(20), at(100)];

    expect(drafts.map((_draft, one) => isOutOfPlace(drafts, one, 100))).toEqual([
      false,
      true,
      false,
      true,
      true,
    ]);
  });

  it("does not check the end where the length is not known", () => {
    expect(isOutOfPlace([at(0), at(500)], 1, 0)).toBe(false);
  });
});
