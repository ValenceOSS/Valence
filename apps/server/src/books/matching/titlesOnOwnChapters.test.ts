import { describe, expect, it } from "vitest";
import { titlesOnOwnChapters } from "@ValenceServer/books/matching/titlesOnOwnChapters";

const chapter = (title: string, startSeconds: number, endSeconds: number) => ({
  title,
  startSeconds,
  endSeconds,
});

const OWN = [chapter("1", 0, 1000), chapter("2", 1000, 2000), chapter("3", 2000, 3000)];

describe("titlesOnOwnChapters", () => {
  it("puts the titles on the files’ own times, however the two drift apart", () => {
    expect(
      titlesOnOwnChapters(
        OWN,
        3000,
        [chapter("A", 0, 980), chapter("B", 980, 1970), chapter("C", 1970, 2950)],
        2950,
      ),
    ).toEqual([chapter("A", 0, 1000), chapter("B", 1000, 2000), chapter("C", 2000, 3000)]);
  });

  it("passes over a chapter for the credits the files do not mark", () => {
    expect(
      titlesOnOwnChapters(
        OWN,
        3000,
        [
          chapter("Opening Credits", 0, 60),
          chapter("A", 60, 1000),
          chapter("B", 1000, 2000),
          chapter("C", 2000, 3000),
        ],
        3000,
      )?.map((one) => one.title),
    ).toEqual(["A", "B", "C"]);
  });

  it("gives nothing where the chapters fall in other places, or there are not as many", () => {
    expect(
      titlesOnOwnChapters(
        OWN,
        3000,
        [chapter("A", 0, 500), chapter("B", 500, 2000), chapter("C", 2000, 3000)],
        3000,
      ),
    ).toBeNull();
    expect(titlesOnOwnChapters(OWN, 3000, [chapter("A", 0, 3000)], 3000)).toBeNull();
    expect(
      titlesOnOwnChapters([chapter("Book", 0, 3000)], 3000, [chapter("A", 0, 3000)], 3000),
    ).toBeNull();
  });
});
