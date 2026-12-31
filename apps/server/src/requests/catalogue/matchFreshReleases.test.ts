import { describe, expect, it } from "vitest";
import { releaseGroupCoverUrl } from "@ValenceServer/requests/musicBrainz/releaseGroupCoverUrl";
import { matchFreshReleases } from "@ValenceServer/requests/catalogue/matchFreshReleases";
import type { FreshRelease } from "@ValenceServer/requests/listenBrainz/FreshRelease";

const aRelease = (
  id: string,
  artist: string,
  date: string,
  more: Partial<FreshRelease> = {},
): FreshRelease => ({
  releaseGroupId: id,
  title: `Title ${id}`,
  artist,
  date,
  type: "Album",
  listens: 0,
  ...more,
});

describe("matchFreshReleases", () => {
  it("keeps the albums and EPs of artists in the library, coming soonest first, then out newest first", () => {
    const found = matchFreshReleases(
      [
        aRelease("later", "Muse", "2026-12-20"),
        aRelease("sooner", "Muse", "2026-12-10"),
        aRelease("old", "Muse", "2026-10-01"),
        aRelease("quiet", "Björk", "2026-11-01", { listens: 1 }),
        aRelease("loud", "Bjork & Friends", "2026-11-01", { listens: 9 }),
        aRelease("strangers", "Somebody Else", "2026-11-01"),
        aRelease("single", "Muse", "2026-11-01", { type: "Single" }),
        aRelease("untyped", "Muse", "2026-11-01", { type: null }),
        aRelease("vague", "Muse", "2026"),
        aRelease("later", "Muse", "2026-12-20"),
      ],
      ["Muse", "Björk"],
      "2026-12-04",
    );

    expect(found.map((one) => [one.title.id, one.isOut])).toEqual([
      ["sooner", false],
      ["later", false],
      ["loud", true],
      ["quiet", true],
      ["old", true],
    ]);
    expect(found[0]?.title).toEqual({
      kind: "album",
      id: "sooner",
      title: "Title sooner",
      subtitle: "Muse",
      year: 2026,
      overview: null,
      posterUrl: releaseGroupCoverUrl("sooner", { title: "Title sooner", artist: "Muse" }),
    });
  });
});
