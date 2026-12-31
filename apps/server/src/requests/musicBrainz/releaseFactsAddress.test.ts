import { describe, expect, it } from "vitest";
import { releaseFactsAddress } from "@ValenceServer/requests/musicBrainz/releaseFactsAddress";

describe("releaseFactsAddress", () => {
  it("lists a release group’s official releases with labels and formats but not songs", () => {
    expect(releaseFactsAddress("rg 1")).toBe(
      "https://musicbrainz.org/ws/2/release?release-group=rg%201&status=official&inc=labels+media+release-groups+artist-credits+genres&limit=100&fmt=json",
    );
  });
});
