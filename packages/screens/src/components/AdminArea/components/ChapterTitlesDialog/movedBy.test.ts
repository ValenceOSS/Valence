import { describe, expect, it } from "vitest";
import { movedBy } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/movedBy";

const at = (startSeconds: number | null) => ({
  key: String(startSeconds),
  title: "",
  clock: "",
  startSeconds,
});

describe("movedBy", () => {
  it("moves all but the first, and one with no time yet", () => {
    expect(movedBy([at(0), at(60), at(null)], -4).map((one) => one.startSeconds)).toEqual([
      0,
      56,
      null,
    ]);
    expect(movedBy([at(0), at(60)], 5)[1]?.clock).toBe("1:05");
  });
});
