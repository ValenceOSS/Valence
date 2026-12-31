import { describe, expect, it } from "vitest";
import { draftsOf } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/draftsOf";

describe("draftsOf", () => {
  it("lays each chapter out with its time as a clock, the first at the start", () => {
    expect(
      draftsOf([
        { title: "Dawn", startSeconds: 0.4, endSeconds: 60 },
        { title: null, startSeconds: 60.5, endSeconds: 120 },
      ]),
    ).toEqual([
      { key: "0", title: "Dawn", clock: "0:00", startSeconds: 0 },
      { key: "1", title: "", clock: "1:00.5", startSeconds: 60.5 },
    ]);
  });
});
