import { describe, expect, it } from "vitest";
import { joinedStretches } from "@ValenceServer/onScreen/joinedStretches";

describe("joinedStretches", () => {
  it("joins stretches that are close together, whatever order they come in", () => {
    expect(
      joinedStretches(
        [
          { startSeconds: 50, endSeconds: 60 },
          { startSeconds: 0, endSeconds: 10 },
          { startSeconds: 15, endSeconds: 20 },
        ],
        5,
      ),
    ).toEqual([
      { startSeconds: 0, endSeconds: 20 },
      { startSeconds: 50, endSeconds: 60 },
    ]);
  });

  it("keeps the longer end of a stretch holding another", () => {
    expect(
      joinedStretches(
        [
          { startSeconds: 0, endSeconds: 40 },
          { startSeconds: 10, endSeconds: 20 },
        ],
        0,
      ),
    ).toEqual([{ startSeconds: 0, endSeconds: 40 }]);
  });
});
