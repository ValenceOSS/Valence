import { describe, expect, it } from "vitest";
import { MUSIC_SOURCES_DEFAULTS } from "@ValenceContracts/schemas/MusicSources";
import { aScratchDatabase } from "@ValenceRequests/db/aScratchDatabase";
import { createDatabaseMusicSourceStore } from "@ValenceRequests/musicSources/createDatabaseMusicSourceStore";

describe("createDatabaseMusicSourceStore", () => {
  it("reads the defaults until somebody changes them", async () => {
    const store = createDatabaseMusicSourceStore(await aScratchDatabase());

    expect(await store.read()).toEqual(MUSIC_SOURCES_DEFAULTS);
  });

  it("keeps an order for songs and one for albums", async () => {
    const store = createDatabaseMusicSourceStore(await aScratchDatabase());
    const sources = {
      songs: ["torrent", "soulseek", "usenet"] as const,
      albums: ["usenet", "torrent", "soulseek"] as const,
    };

    expect(await store.write({ songs: [...sources.songs], albums: [...sources.albums] })).toEqual(
      sources,
    );
    expect(await store.read()).toEqual(sources);
  });

  it("goes back to searching albums everywhere at once", async () => {
    const store = createDatabaseMusicSourceStore(await aScratchDatabase());

    await store.write({
      songs: ["usenet", "torrent", "soulseek"],
      albums: ["usenet", "torrent", "soulseek"],
    });
    await store.write({ songs: ["usenet", "torrent", "soulseek"], albums: null });

    expect((await store.read()).albums).toBeNull();
  });
});
