import { describe, expect, it } from "vitest";
import { snapToOwnChapters } from "@ValenceServer/books/matching/snapToOwnChapters";

const chapter = (title: string, startSeconds: number, endSeconds: number) => ({
  title,
  startSeconds,
  endSeconds,
});

describe("snapToOwnChapters", () => {
  it("starts a chapter where the files do when they are close, and at its own time otherwise", () => {
    expect(
      snapToOwnChapters([chapter("1", 0, 103), chapter("2", 103, 900)], 900, [
        chapter("A", 0, 100),
        chapter("B", 100, 500),
        chapter("C", 500, 898),
      ]),
    ).toEqual([chapter("A", 0, 103), chapter("B", 103, 500), chapter("C", 500, 900)]);
  });

  it("moves only the nearest of two chapters to the same place", () => {
    expect(
      snapToOwnChapters([chapter("1", 0, 100), chapter("2", 100, 900)], 900, [
        chapter("A", 0, 97),
        chapter("B", 97, 101),
        chapter("C", 101, 900),
      ]).map((one) => one.startSeconds),
    ).toEqual([0, 97, 100]);
  });

  it("leaves out a chapter starting after the end", () => {
    expect(
      snapToOwnChapters([], 900, [chapter("A", 0, 902), chapter("End Credits", 902, 910)]),
    ).toEqual([chapter("A", 0, 900)]);
  });
});
