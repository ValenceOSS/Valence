import { describe, expect, it } from "vitest";
import { readDeezerRelatedArtists } from "@ValenceServer/music/web/deezer/readDeezerRelatedArtists";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const webOf = (answers: Readonly<Record<string, JsonValue>>): MusicWeb => ({
  json: (url) =>
    Promise.resolve(Object.entries(answers).find(([path]) => url.includes(path))?.[1] ?? null),
  bytes: () => Promise.resolve(null),
  text: () => Promise.resolve(null),
});

describe("readDeezerRelatedArtists", () => {
  it("reads the artists Deezer says are like one", async () => {
    const web = webOf({ "artist/5/related?limit=3": { data: [{ id: 6, name: "Similar" }] } });

    await expect(readDeezerRelatedArtists(web, 5, 3)).resolves.toEqual([
      { id: 6, name: "Similar" },
    ]);
    await expect(readDeezerRelatedArtists(webOf({}), 5, 3)).resolves.toEqual([]);
  });
});
