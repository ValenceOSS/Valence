import { describe, expect, it, vi } from "vitest";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import { readAlbumFacts } from "@ValenceServer/requests/musicBrainz/readAlbumFacts";
import { describeAlbumForRequest } from "@ValenceServer/requests/musicBrainz/describeAlbumForRequest";

const GROUP = {
  id: "00000000-0000-4000-8000-000000000001",
  title: "An Album",
  "primary-type": "Album",
  "secondary-types": ["Live"],
  "first-release-date": "2025-08-29",
  "artist-credit": [{ name: "An Artist", joinphrase: "" }],
  genres: [
    { name: "pop", count: 5 },
    { name: "dance-pop", count: 9 },
    { name: "disco", count: 1 },
    { name: "synth-pop", count: 2 },
  ],
};

const RELEASES: JsonValue = {
  "release-count": 3,
  releases: [
    {
      date: "2025-09-12",
      "label-info": [{ "catalog-number": "LP-1", label: { name: "Island" } }],
      media: [{ format: '12" Vinyl' }],
      "release-group": GROUP,
    },
    {
      date: "2025-08-29",
      "label-info": [{ "catalog-number": "00602", label: { name: "Island Records" } }],
      media: [{ format: "Digital Media" }],
      "release-group": GROUP,
    },
    {
      date: "2025-08-29",
      "label-info": [],
      media: [{ format: "Digital Media" }],
      "release-group": GROUP,
    },
  ],
};

const aWeb = (group: JsonValue | null, releases: JsonValue | null) => {
  const json = vi.fn((url: string) =>
    Promise.resolve(url.includes("/release-group/") ? group : releases),
  );

  return { web: { json }, json };
};

describe("readAlbumFacts", () => {
  it("reads when it came out, what it is, its first label, its formats, editions and genres", async () => {
    const { web, json } = aWeb(GROUP, RELEASES);

    await expect(readAlbumFacts(web, "rg-1")).resolves.toEqual({
      releasedOn: "2025-08-29",
      type: "Album · Live",
      label: "Island Records",
      catalogueNumber: "00602",
      formats: ["Digital Media", '12" Vinyl'],
      editions: 3,
      genres: ["dance-pop", "pop", "synth-pop"],
    });
    expect(json).not.toHaveBeenCalledWith(
      "https://musicbrainz.org/ws/2/release-group/rg-1?inc=artist-credits+genres&fmt=json",
    );
  });

  it("reads an album with no official release on its own", async () => {
    const { web, json } = aWeb(
      { ...GROUP, genres: [{ name: "ambient", count: 2 }] },
      { "release-count": 0, releases: [] },
    );

    await expect(readAlbumFacts(web, "rg-1")).resolves.toMatchObject({
      releasedOn: "2025-08-29",
      genres: ["ambient"],
      editions: 0,
    });
    expect(json).toHaveBeenCalledWith(
      "https://musicbrainz.org/ws/2/release-group/rg-1?inc=artist-credits+genres&fmt=json",
    );
  });

  it("reads nothing where MusicBrainz does not know the album", async () => {
    const { web } = aWeb(null, null);

    await expect(readAlbumFacts(web, "rg-1")).resolves.toBeNull();
  });
});

describe("readAlbumFacts alongside the album page", () => {
  it("asks for the album at the address the album page does, and every release in one page", async () => {
    const asked = (calls: string[]) => ({
      json: (url: string) => {
        calls.push(url);

        return Promise.resolve(url.includes("/release-group/") ? GROUP : RELEASES);
      },
      bytes: () => Promise.resolve(null),
      text: () => Promise.resolve(null),
    });
    const facts: string[] = [];
    const page: string[] = [];

    await readAlbumFacts(asked(facts), "rg-1");
    await describeAlbumForRequest(asked(page), "rg-1", false);

    expect(facts[0]).toBe(page[0]);
    expect(facts[1]).toContain("inc=labels+media+release-groups+artist-credits+genres&limit=100");
    expect(facts[1]).not.toContain("recordings");
  });
});
