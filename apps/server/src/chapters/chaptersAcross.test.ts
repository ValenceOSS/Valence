import { describe, expect, it } from "vitest";
import { chaptersAcross } from "@ValenceServer/chapters/chaptersAcross";

describe("chaptersAcross", () => {
  it("times marks across the whole book, and takes a file with none as one chapter", () => {
    expect(
      chaptersAcross([
        { title: "Track 1", durationSeconds: 100 },
        {
          title: "Track 2",
          durationSeconds: 50,
          marks: [
            { title: "A", startSeconds: 0, endSeconds: 20 },
            { title: "B", startSeconds: 20, endSeconds: 50 },
          ],
        },
      ]),
    ).toEqual([
      { title: "Track 1", startSeconds: 0, endSeconds: 100 },
      { title: "A", startSeconds: 100, endSeconds: 120 },
      { title: "B", startSeconds: 120, endSeconds: 150 },
    ]);
  });
});
