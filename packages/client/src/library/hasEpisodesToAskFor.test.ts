import { describe, expect, it } from "vitest";
import { hasEpisodesToAskFor } from "@ValenceClient/library/hasEpisodesToAskFor";

const missing = (at: number) => ({ at, episode: null });

describe("hasEpisodesToAskFor", () => {
  it("finds an episode nobody has asked for, aired or still to come", () => {
    expect(hasEpisodesToAskFor([missing(2)], [], 1)).toBe(true);
  });

  it("finds nothing where every missing episode is on its way", () => {
    expect(
      hasEpisodesToAskFor(
        [missing(2), missing(3)],
        [
          { season: 1, episode: 2, state: "requested" },
          { season: 1, episode: 3, state: "awaitingApproval" },
        ],
        1,
      ),
    ).toBe(false);
  });
});
