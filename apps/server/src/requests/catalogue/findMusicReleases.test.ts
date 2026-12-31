import { describe, expect, it, vi } from "vitest";
import { findMusicReleases } from "@ValenceServer/requests/catalogue/findMusicReleases";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const aGroup = (id: string, date: string, secondary: string[] = [], credit = true) => ({
  id,
  title: `Title ${id.slice(-2)}`,
  "primary-type": "Album",
  "secondary-types": secondary,
  "first-release-date": date,
  disambiguation: "",
  "artist-credit": credit ? [{ name: "Muse", joinphrase: "" }] : [],
});

const ID = (end: string) => `0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f${end}`;

const webOf = (byArtist: Readonly<Record<string, JsonValue>>): MusicWeb => ({
  json: (url) =>
    Promise.resolve(
      Object.entries(byArtist).find(([artist]) =>
        decodeURIComponent(url).includes(`arid:${artist}`),
      )?.[1] ?? null,
    ),
  bytes: () => Promise.resolve(null),
  text: () => Promise.resolve(null),
});

describe("findMusicReleases", () => {
  it("finds what the library’s artists have out lately or coming, leaving out compilations, live records and repeats", async () => {
    const web = webOf({
      muse: {
        "release-groups": [
          aGroup(ID("01"), "2026-12-20"),
          aGroup(ID("02"), "2026-11-01"),
          aGroup(ID("03"), "2026-11-20", ["Live"]),
          aGroup(ID("04"), "2026"),
          aGroup(ID("05"), "2020-01-01"),
          aGroup(ID("06"), "2029-01-01"),
        ],
      },
      found: {
        "release-groups": [
          aGroup(ID("01"), "2026-12-20"),
          aGroup(ID("07"), "2026-12-10", [], false),
        ],
      },
    });
    const findArtist = vi.fn((name: string) => Promise.resolve(name === "Found" ? "found" : null));

    const found = await findMusicReleases(
      web,
      [
        { name: "Muse", musicBrainzId: "muse" },
        { name: "Found", musicBrainzId: null },
        { name: "Unknown", musicBrainzId: null },
      ],
      findArtist,
      "2026-12-04",
    );

    expect(found.map((one) => [one.title.id, one.isOut, one.title.subtitle])).toEqual([
      [ID("07"), false, "Found"],
      [ID("01"), false, "Muse"],
      [ID("02"), true, "Muse"],
    ]);
    expect(findArtist).toHaveBeenCalledTimes(2);
  });
});
