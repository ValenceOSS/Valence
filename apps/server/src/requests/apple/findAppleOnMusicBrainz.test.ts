import { describe, expect, it } from "vitest";
import { findAppleOnMusicBrainz } from "@ValenceServer/requests/apple/findAppleOnMusicBrainz";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const webOf = (answer: (url: string) => JsonValue | null): MusicWeb => ({
  json: (url) => Promise.resolve(answer(url)),
  bytes: () => Promise.resolve(null),
  text: () => Promise.resolve(null),
});

const FOUND = "0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f01";

describe("findAppleOnMusicBrainz", () => {
  it("finds an artist charted by name", async () => {
    const web = webOf((url) =>
      decodeURIComponent(url).includes('artist:"Muse"')
        ? { artists: [{ id: FOUND, score: 100 }] }
        : null,
    );

    await expect(findAppleOnMusicBrainz(web, "artist", "artist:Muse")).resolves.toBe(FOUND);
  });

  it("finds an artist charted by Apple’s id, through the name Apple gives it", async () => {
    const web = webOf((url) =>
      url.includes("itunes.apple.com/lookup?id=42")
        ? { results: [{ artistName: "Muse" }] }
        : decodeURIComponent(url).includes('artist:"Muse"')
          ? { artists: [{ id: FOUND, score: 100 }] }
          : null,
    );

    await expect(findAppleOnMusicBrainz(web, "artist", "artistid:42")).resolves.toBe(FOUND);
    await expect(
      findAppleOnMusicBrainz(
        webOf(() => ({ results: [] })),
        "artist",
        "artistid:42",
      ),
    ).resolves.toBeNull();
  });

  it("finds an album, trying again without the edition Apple names where the full title is not found", async () => {
    const asked: string[] = [];
    const web = webOf((url) => {
      const said = decodeURIComponent(url);

      asked.push(said);

      if (url.includes("itunes.apple.com/lookup?id=7")) {
        return { results: [{ collectionName: "Origin (Deluxe Edition)", artistName: "Muse" }] };
      }

      return said.includes('releasegroup:"Origin" AND')
        ? { "release-groups": [{ id: FOUND, score: 100 }] }
        : { "release-groups": [] };
    });

    await expect(findAppleOnMusicBrainz(web, "album", "7")).resolves.toBe(FOUND);
    expect(asked.filter((said) => said.includes("musicbrainz"))).toHaveLength(2);
  });

  it("asks once of an album whose title is already plain, and finds nothing Apple does not know", async () => {
    let asked = 0;
    const web = webOf((url) => {
      if (url.includes("itunes.apple.com")) {
        return { results: [{ collectionName: "Origin" }] };
      }

      asked += 1;

      return { "release-groups": [] };
    });

    await expect(findAppleOnMusicBrainz(web, "album", "7")).resolves.toBeNull();
    expect(asked).toBe(1);
    await expect(
      findAppleOnMusicBrainz(
        webOf(() => ({ results: [{}] })),
        "album",
        "7",
      ),
    ).resolves.toBeNull();
  });

  it("asks Apple nothing for an album whose chart already gave its title and artist", async () => {
    const asked: string[] = [];
    const web = {
      json: (url: string) => {
        asked.push(new URL(url).host);

        return Promise.resolve({ "release-groups": [] });
      },
      bytes: () => Promise.resolve(null),
      text: () => Promise.resolve(null),
    };

    await findAppleOnMusicBrainz(web, "album", "1772699510", {
      title: "An Album",
      artist: "A Band",
    });

    expect(asked).not.toContain("itunes.apple.com");
  });
});
