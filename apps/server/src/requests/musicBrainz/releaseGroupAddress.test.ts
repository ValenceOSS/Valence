import { describe, expect, it } from "vitest";
import { releaseGroupAddress } from "@ValenceServer/requests/musicBrainz/releaseGroupAddress";

describe("releaseGroupAddress", () => {
  it("describes a release group with its artists and genres together", () => {
    expect(releaseGroupAddress("rg 1")).toBe(
      "https://musicbrainz.org/ws/2/release-group/rg%201?inc=artist-credits+genres&fmt=json",
    );
  });
});
