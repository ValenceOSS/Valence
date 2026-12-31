import { describe, expect, it } from "vitest";
import { episodeOnTheWayOf } from "@ValenceClient/requests/episodeOnTheWayOf";

const ON_THE_WAY = [
  { season: 1, episode: 1, state: "downloading" as const },
  { season: 2, episode: 1, state: "requested" as const },
];

describe("episodeOnTheWayOf", () => {
  it("finds an episode by its season and number", () => {
    expect(episodeOnTheWayOf(ON_THE_WAY, 2, 1)).toBe("requested");
    expect(episodeOnTheWayOf(ON_THE_WAY, 1, 1)).toBe("downloading");
  });

  it("finds nothing for an episode not on its way, or one with no season", () => {
    expect(episodeOnTheWayOf(ON_THE_WAY, 1, 2)).toBeNull();
    expect(episodeOnTheWayOf(ON_THE_WAY, null, 1)).toBeNull();
  });
});
