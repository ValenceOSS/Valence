import { describe, expect, it } from "vitest";
import { findDeezerArtist } from "@ValenceServer/music/web/deezer/findDeezerArtist";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const webOf = (answers: Readonly<Record<string, JsonValue>>): MusicWeb => ({
  json: (url) =>
    Promise.resolve(Object.entries(answers).find(([path]) => url.includes(path))?.[1] ?? null),
  bytes: () => Promise.resolve(null),
  text: () => Promise.resolve(null),
});

describe("findDeezerArtist", () => {
  it("finds the artist Deezer knows by the same name", async () => {
    const web = webOf({
      "search/artist?q=Beyonc": {
        data: [
          { id: 1, name: "Beyoncé Tribute" },
          { id: 2, name: "Beyonce" },
        ],
      },
    });

    await expect(findDeezerArtist(web, "Beyoncé")).resolves.toBe(2);
  });

  it("finds nobody where no name matches or Deezer did not answer", async () => {
    await expect(
      findDeezerArtist(webOf({ "search/artist": { data: [{ id: 1, name: "Other" }] } }), "Muse"),
    ).resolves.toBeNull();
    await expect(findDeezerArtist(webOf({}), "Muse")).resolves.toBeNull();
  });
});
