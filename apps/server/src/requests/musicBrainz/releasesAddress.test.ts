import { describe, expect, it } from "vitest";
import { releasesAddress } from "@ValenceServer/requests/musicBrainz/releasesAddress";

describe("releasesAddress", () => {
  it("lists a page of an artist’s releases with their songs", () => {
    expect(releasesAddress({ artist: "a 1" }, 2, 100)).toBe(
      "https://musicbrainz.org/ws/2/release?artist=a%201&status=official&inc=recordings+release-groups&limit=100&offset=200&fmt=json",
    );
  });

  it("lists one release group’s releases", () => {
    expect(releasesAddress({ releaseGroup: "rg-1" }, 0, 100)).toContain("release-group=rg-1&");
  });
});
