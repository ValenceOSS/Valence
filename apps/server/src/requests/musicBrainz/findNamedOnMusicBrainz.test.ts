import { describe, expect, it } from "vitest";
import { findNamedOnMusicBrainz } from "@ValenceServer/requests/musicBrainz/findNamedOnMusicBrainz";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const webOf = (answer: (url: string) => JsonValue | null): MusicWeb => ({
  json: (url) => Promise.resolve(answer(url)),
  bytes: () => Promise.resolve(null),
  text: () => Promise.resolve(null),
});

const SURE = "0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f01";
const UNSURE = "0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f02";

describe("findNamedOnMusicBrainz", () => {
  it("finds an artist MusicBrainz is sure of by name", async () => {
    const asked: string[] = [];
    const web = webOf((url) => {
      asked.push(decodeURIComponent(url));

      return {
        artists: [
          { id: UNSURE, score: 60 },
          { id: SURE, score: 95 },
        ],
      };
    });

    await expect(findNamedOnMusicBrainz(web, "artist", "Muse", null)).resolves.toBe(SURE);
    expect(asked[0]).toContain('/ws/2/artist/?query=artist:"Muse"');
  });

  it("finds an album by its title and artist", async () => {
    const asked: string[] = [];
    const web = webOf((url) => {
      asked.push(decodeURIComponent(url));

      return { "release-groups": [{ id: SURE, score: 100 }] };
    });

    await expect(findNamedOnMusicBrainz(web, "album", "Origin", "Muse")).resolves.toBe(SURE);
    expect(asked[0]).toContain(
      '/ws/2/release-group/?query=releasegroup:"Origin" AND artist:"Muse"',
    );
  });

  it("finds nothing it is unsure of, or where MusicBrainz said nothing", async () => {
    await expect(
      findNamedOnMusicBrainz(
        webOf(() => ({ artists: [{ id: UNSURE, score: 60 }] })),
        "artist",
        "x",
        null,
      ),
    ).resolves.toBeNull();
    await expect(
      findNamedOnMusicBrainz(
        webOf(() => ({})),
        "album",
        "x",
        null,
      ),
    ).resolves.toBeNull();
    await expect(
      findNamedOnMusicBrainz(
        webOf(() => null),
        "album",
        "x",
        "y",
      ),
    ).resolves.toBeNull();
  });
});
