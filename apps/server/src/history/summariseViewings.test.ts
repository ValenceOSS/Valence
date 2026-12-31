import { describe, expect, it } from "vitest";
import { summariseViewings } from "@ValenceServer/history/summariseViewings";

const aViewing = (
  seconds: number,
  { timesFinished = 0, seriesId = null }: { timesFinished?: number; seriesId?: string | null } = {},
) => ({ secondsWatched: seconds, timesFinished, seriesId });

describe("summariseViewings", () => {
  it("says nothing was watched where there is no history", () => {
    expect(summariseViewings([])).toEqual({
      secondsWatched: 0,
      filmsFinished: 0,
      episodesFinished: 0,
      showsWatched: 0,
    });
  });

  it("adds up the time watched, rounded to a whole second", () => {
    expect(summariseViewings([aViewing(60.4), aViewing(30.3)]).secondsWatched).toBe(91);
  });

  it("counts finished films apart from finished episodes", () => {
    const summary = summariseViewings([
      aViewing(100, { timesFinished: 1 }),
      aViewing(100),
      aViewing(100, { timesFinished: 1, seriesId: "one" }),
      aViewing(100, { timesFinished: 1, seriesId: "one" }),
    ]);

    expect(summary.filmsFinished).toBe(1);
    expect(summary.episodesFinished).toBe(2);
  });

  it("counts every time a tally says something was finished", () => {
    const summary = summariseViewings([
      aViewing(100, { timesFinished: 3 }),
      aViewing(100, { timesFinished: 2, seriesId: "one" }),
    ]);

    expect(summary.filmsFinished).toBe(3);
    expect(summary.episodesFinished).toBe(2);
  });

  it("counts each series once, finished or not", () => {
    expect(
      summariseViewings([
        aViewing(10, { seriesId: "one" }),
        aViewing(10, { seriesId: "one", timesFinished: 1 }),
        aViewing(10, { seriesId: "two" }),
      ]).showsWatched,
    ).toBe(2);
  });
});
