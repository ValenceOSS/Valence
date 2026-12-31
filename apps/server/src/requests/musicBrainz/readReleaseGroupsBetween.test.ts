import { describe, expect, it } from "vitest";
import { readReleaseGroupsBetween } from "@ValenceServer/requests/musicBrainz/readReleaseGroupsBetween";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const webOf = (answer: (url: string) => JsonValue | null): MusicWeb => ({
  json: (url) => Promise.resolve(answer(url)),
  bytes: () => Promise.resolve(null),
  text: () => Promise.resolve(null),
});

const GROUP = {
  id: "0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f01",
  title: "New Album",
  "primary-type": "Album",
  "secondary-types": [],
  "first-release-date": "2026-11-01",
  disambiguation: "",
  "artist-credit": [{ name: "Muse", joinphrase: "" }],
};

describe("readReleaseGroupsBetween", () => {
  it("reads an artist’s albums and EPs that came out between two dates", async () => {
    const asked: string[] = [];
    const web = webOf((url) => {
      asked.push(decodeURIComponent(url));

      return { "release-groups": [GROUP, { broken: true }] };
    });

    await expect(
      readReleaseGroupsBetween(web, "artist-1", "2026-10-01", "2026-12-31"),
    ).resolves.toEqual([GROUP]);
    expect(asked[0]).toContain("arid:artist-1 AND firstreleasedate:[2026-10-01 TO 2026-12-31]");
  });

  it("reads nothing where MusicBrainz said nothing", async () => {
    await expect(
      readReleaseGroupsBetween(
        webOf(() => null),
        "a",
        "b",
        "c",
      ),
    ).resolves.toEqual([]);
  });
});
