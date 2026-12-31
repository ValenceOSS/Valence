import { describe, expect, it } from "vitest";
import { rankOfReleaseGroup } from "@ValenceServer/requests/musicBrainz/rankOfReleaseGroup";

describe("rankOfReleaseGroup", () => {
  it("puts an album first, then an EP or single, then anything else, then compilations", () => {
    expect(rankOfReleaseGroup({ "primary-type": "Album", "secondary-types": [] })).toBe(0);
    expect(rankOfReleaseGroup({ "primary-type": "Single", "secondary-types": [] })).toBe(1);
    expect(rankOfReleaseGroup({ "primary-type": "EP", "secondary-types": [] })).toBe(1);
    expect(rankOfReleaseGroup({ "primary-type": "Broadcast", "secondary-types": [] })).toBe(2);
    expect(
      rankOfReleaseGroup({ "primary-type": "Album", "secondary-types": ["Compilation"] }),
    ).toBe(3);
  });
});
