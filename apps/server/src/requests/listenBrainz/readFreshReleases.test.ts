import { describe, expect, it } from "vitest";
import { readFreshReleases } from "@ValenceServer/requests/listenBrainz/readFreshReleases";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const webOf = (answer: (url: string) => JsonValue | null): MusicWeb => ({
  json: (url) => Promise.resolve(answer(url)),
  bytes: () => Promise.resolve(null),
  text: () => Promise.resolve(null),
});

describe("readFreshReleases", () => {
  it("reads the releases ListenBrainz says are just out or coming", async () => {
    const web = webOf((url) =>
      url.includes("fresh-releases/?days=90&past=true&future=true")
        ? {
            payload: {
              releases: [
                {
                  release_group_mbid: "0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f01",
                  release_name: "Album",
                  artist_credit_name: "Artist",
                  release_date: "2026-12-01",
                  release_group_primary_type: "Album",
                  listen_count: null,
                },
                { broken: true },
              ],
            },
          }
        : null,
    );

    await expect(readFreshReleases(web)).resolves.toEqual([
      {
        releaseGroupId: "0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f01",
        title: "Album",
        artist: "Artist",
        date: "2026-12-01",
        type: "Album",
        listens: 0,
      },
    ]);
  });

  it("says it could not read them where ListenBrainz did not answer", async () => {
    await expect(readFreshReleases(webOf(() => null))).resolves.toBeNull();
  });
});
