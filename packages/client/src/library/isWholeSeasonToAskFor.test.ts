import { describe, expect, it } from "vitest";
import { aMediaSummary } from "@ValenceClient/testing/aMediaSummary";
import { isWholeSeasonToAskFor } from "@ValenceClient/library/isWholeSeasonToAskFor";

const missing = (at: number) => ({ at, episode: null });

const held = (at: number) => ({
  at,
  episode: aMediaSummary({ episodeNumber: at }),
});

describe("isWholeSeasonToAskFor", () => {
  it("says a season with nothing here and nothing asked for is to be asked for whole", () => {
    expect(isWholeSeasonToAskFor([missing(1), missing(2)], [], 2)).toBe(true);
  });

  it("says it is not where an episode is here or on its way", () => {
    expect(isWholeSeasonToAskFor([held(1), missing(2)], [], 2)).toBe(false);
    expect(
      isWholeSeasonToAskFor(
        [missing(1), missing(2)],
        [{ season: 2, episode: 1, state: "requested" }],
        2,
      ),
    ).toBe(false);
  });
});
