import { describe, expect, it, vi } from "vitest";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import { readAlbumGroup } from "@ValenceServer/requests/musicBrainz/readAlbumGroup";

const GROUP = {
  id: "00000000-0000-4000-8000-000000000001",
  title: "An Album",
  "primary-type": "Album",
  "secondary-types": [],
  "first-release-date": "2024-01-01",
  disambiguation: "",
  "artist-credit": [{ name: "An Artist", joinphrase: "" }],
};

const aWeb = (group: JsonValue, releases: JsonValue) => {
  const json = vi.fn((url: string) =>
    Promise.resolve(url.includes("/release-group/") ? group : releases),
  );

  return { web: { json }, json };
};

describe("readAlbumGroup", () => {
  it("reads the album out of its releases, with its own genres, without asking again", async () => {
    const { web, json } = aWeb(null, {
      releases: [
        {
          "release-group": {
            ...GROUP,
            genres: [
              { name: "rock", count: 2 },
              { name: "art rock", count: 5 },
            ],
          },
        },
        { "release-group": GROUP },
      ],
    });

    await expect(readAlbumGroup(web, "rg-1")).resolves.toEqual({
      ...GROUP,
      genres: [
        { name: "art rock", count: 5 },
        { name: "rock", count: 2 },
      ],
    });
    expect(json).toHaveBeenCalledTimes(1);
  });

  it("reads the album on its own where its releases do not say who it is by", async () => {
    const { web, json } = aWeb(
      { ...GROUP, genres: [] },
      { releases: [{ "release-group": { ...GROUP, "artist-credit": [] } }] },
    );

    await expect(readAlbumGroup(web, "rg-1")).resolves.toMatchObject({
      "artist-credit": [{ name: "An Artist", joinphrase: "" }],
    });
    expect(json).toHaveBeenCalledTimes(2);
  });

  it("does not ask again where its releases could not be read at all", async () => {
    const { web, json } = aWeb({ ...GROUP, genres: [] }, null);

    await expect(readAlbumGroup(web, "rg-1")).resolves.toBeNull();
    expect(json).toHaveBeenCalledTimes(1);
  });

  it("reads an album with no official release on its own", async () => {
    const { web } = aWeb({ ...GROUP, genres: [{ name: "ambient", count: 1 }] }, { releases: [] });

    await expect(readAlbumGroup(web, "rg-1")).resolves.toEqual({
      ...GROUP,
      genres: [{ name: "ambient", count: 1 }],
    });
  });

  it("reads nothing where MusicBrainz does not know the album", async () => {
    await expect(readAlbumGroup(aWeb(null, { releases: [] }).web, "rg-1")).resolves.toBeNull();
  });
});
