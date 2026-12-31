import { describe, expect, it } from "vitest";
import { tallyViewings } from "@ValenceServer/history/tallyViewings";

const aViewing = (
  profileId: string,
  mediaItemId: string,
  secondsWatched: number,
  timesFinished = 0,
) => ({ profileId, mediaItemId, secondsWatched, timesFinished });

describe("tallyViewings", () => {
  it("keeps nothing of nothing", () => {
    expect(tallyViewings([])).toEqual([]);
  });

  it("adds up one profile’s viewings of one title, and the times it was finished", () => {
    expect(
      tallyViewings([
        aViewing("pat", "film", 600, 1),
        aViewing("pat", "film", 300),
        aViewing("pat", "film", 7_200, 1),
      ]),
    ).toEqual([{ profileId: "pat", mediaItemId: "film", secondsWatched: 8_100, timesFinished: 2 }]);
  });

  it("adds a tally already kept to newer viewings", () => {
    expect(
      tallyViewings([aViewing("pat", "film", 9_000, 3), aViewing("pat", "film", 600, 1)]),
    ).toEqual([{ profileId: "pat", mediaItemId: "film", secondsWatched: 9_600, timesFinished: 4 }]);
  });

  it("keeps one profile’s tally apart from another’s, and one title’s from another’s", () => {
    expect(
      tallyViewings([
        aViewing("pat", "film", 60),
        aViewing("sam", "film", 60),
        aViewing("pat", "other", 60),
      ]),
    ).toHaveLength(3);
  });
});
