import { describe, expect, it } from "vitest";
import { releaseGroupCoverUrl } from "@ValenceServer/requests/musicBrainz/releaseGroupCoverUrl";
import { discographyOf } from "@ValenceServer/music/discography/discographyOf";
import type { CatalogueAlbum } from "@ValenceContracts/schemas/MediaRequest";

const GROUP_A = "0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f01";
const GROUP_B = "0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f02";
const GROUP_C = "0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f03";

const anAlbum = (id: string, title: string, firstReleased: string | null): CatalogueAlbum => ({
  id,
  title,
  type: "album",
  firstReleased,
});

describe("discographyOf", () => {
  it("lists what an artist put out newest first, each with its cover", () => {
    const releases = discographyOf(
      [anAlbum(GROUP_A, "Debut", "2010-05-01"), anAlbum(GROUP_B, "Second", "2014-01-01")],
      { name: "Band", musicBrainzId: null, albums: [] },
    );

    expect(releases).toEqual([
      {
        id: GROUP_B,
        title: "Second",
        type: "album",
        year: 2014,
        coverUrl: releaseGroupCoverUrl(GROUP_B, { title: "Second", artist: "Band", type: "album" }),
        albumId: null,
      },
      {
        id: GROUP_A,
        title: "Debut",
        type: "album",
        year: 2010,
        coverUrl: releaseGroupCoverUrl(GROUP_A, { title: "Debut", artist: "Band", type: "album" }),
        albumId: null,
      },
    ]);
  });

  it("finds an album in the library by its release group, or else by its title however it is written", () => {
    const releases = discographyOf(
      [
        anAlbum(GROUP_A, "Debut", "2010-05-01"),
        anAlbum(GROUP_B, "Short n’ Sweet", "2024-08-23"),
        anAlbum(GROUP_C, "Unreleased", null),
      ],
      {
        name: "Singer",
        musicBrainzId: null,
        albums: [
          { id: "owned-a", title: "Something else", releaseGroupId: GROUP_A },
          { id: "owned-b", title: "Short n' Sweet (Deluxe)", releaseGroupId: null },
        ],
      },
    );

    expect(releases.map((release) => [release.title, release.albumId, release.year])).toEqual([
      ["Short n’ Sweet", "owned-b", 2024],
      ["Debut", "owned-a", 2010],
      ["Unreleased", null, null],
    ]);
  });
});
