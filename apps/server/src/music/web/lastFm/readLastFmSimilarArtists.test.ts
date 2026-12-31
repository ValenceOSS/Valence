import { describe, expect, it } from "vitest";
import { readLastFmSimilarArtists } from "@ValenceServer/music/web/lastFm/readLastFmSimilarArtists";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const webOf = (answers: Readonly<Record<string, JsonValue>>): MusicWeb => ({
  json: (url) =>
    Promise.resolve(Object.entries(answers).find(([path]) => url.includes(path))?.[1] ?? null),
  bytes: () => Promise.resolve(null),
  text: () => Promise.resolve(null),
});

describe("readLastFmSimilarArtists", () => {
  it("reads the names Last.fm gives of artists like one", async () => {
    const web = webOf({
      "method=artist.getsimilar&artist=Muse&api_key=k": {
        similarartists: { artist: [{ name: "Radiohead" }, { name: "Placebo" }] },
      },
    });

    await expect(readLastFmSimilarArtists(web, "k", "Muse", 2)).resolves.toEqual([
      "Radiohead",
      "Placebo",
    ]);
    await expect(readLastFmSimilarArtists(webOf({}), "k", "Muse", 2)).resolves.toEqual([]);
  });
});
