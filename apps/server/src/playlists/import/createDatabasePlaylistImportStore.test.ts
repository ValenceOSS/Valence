import { describe, expect, it } from "vitest";
import { playlist } from "@ValenceServer/db/Schema";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { createDatabasePlaylistImportStore } from "@ValenceServer/playlists/import/createDatabasePlaylistImportStore";

const STARTING_POSTGRES_MS = 60_000;

const PLAYLIST_ID = "6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0b0b";

describe("createDatabasePlaylistImportStore", () => {
  it(
    "keeps where a playlist was imported from and when it was last brought up to date",
    async () => {
      const { db } = await aHousehold();
      const store = createDatabasePlaylistImportStore(db);

      await db.insert(playlist).values({ id: PLAYLIST_ID, profileId: "pat", name: "Synced" });

      expect(await store.read(PLAYLIST_ID)).toBeNull();

      await store.keep(PLAYLIST_ID, {
        kind: "listenbrainz",
        playlistId: "0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f01",
      });
      await store.keep(PLAYLIST_ID, {
        kind: "listenbrainz",
        playlistId: "0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f02",
      });

      const kept = await store.read(PLAYLIST_ID);

      expect(kept?.source).toEqual({
        kind: "listenbrainz",
        playlistId: "0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f02",
      });
      expect(kept?.syncedAt).toBeInstanceOf(Date);
    },
    STARTING_POSTGRES_MS,
  );
});
