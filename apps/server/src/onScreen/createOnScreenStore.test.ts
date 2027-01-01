import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { library, mediaItem, mediaOnScreen } from "@ValenceServer/db/Schema";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import { createOnScreenStore } from "@ValenceServer/onScreen/createOnScreenStore";

const STARTING_THE_DATABASE_MS = 60_000;

const member = (personId: number, name: string) => ({
  personId,
  name,
  role: "Somebody",
  imageUrl: null,
});

describe("createOnScreenStore", () => {
  it(
    "keeps faces and songs apart, and forgets both once the file or its match is another",
    async () => {
      const db = await aMigratedDatabase();
      const store = createOnScreenStore(db);
      const faces = [{ personId: 1, appearances: [{ startSeconds: 1, endSeconds: 2 }] }];
      const songs = [
        { title: "Ebb", artist: "The Tide", album: null, startSeconds: 3, endSeconds: 4 },
      ];

      await db
        .insert(library)
        .values({ id: "shows", name: "Shows", kind: "shows", path: "/shows" });
      await db.insert(mediaItem).values({
        ...aMediaItemRow("one", "shows"),
        modifiedAtMs: 5,
        sizeBytes: 9,
        externalId: "77",
        seriesTitle: "Harbour",
        castMembers: [member(1, "Regular")],
        guestStars: [member(2, "Guest")],
      });

      await expect(store.find("one")).resolves.toMatchObject({
        title: "Harbour",
        hasFaces: false,
        hasSongs: false,
      });

      await expect(store.waiting({ faces: true, songs: false })).resolves.toEqual(["one"]);
      await store.keepFaces("one", "5:9:77", faces);
      await expect(store.waiting({ faces: true, songs: false })).resolves.toEqual([]);
      await expect(store.waiting({ faces: true, songs: true })).resolves.toEqual(["one"]);
      await expect(store.find("one")).resolves.toMatchObject({ hasFaces: true, hasSongs: false });

      await store.keepSongs("one", "5:9:77", songs);
      await expect(store.read("one")).resolves.toEqual({
        cast: [member(2, "Guest"), member(1, "Regular")],
        faces,
        songs,
      });

      await db.update(mediaItem).set({ modifiedAtMs: 6 }).where(eq(mediaItem.id, "one"));
      await expect(store.find("one")).resolves.toMatchObject({ hasFaces: false, hasSongs: false });
      await expect(store.read("one")).resolves.toMatchObject({ faces: [], songs: [] });
      await expect(store.read("nothing")).resolves.toBeNull();
      await expect(store.waiting({ faces: false, songs: true })).resolves.toEqual(["one"]);

      await store.keepSongs("one", "6:9:77", []);
      await expect(store.waiting({ faces: false, songs: true })).resolves.toEqual([]);
      await db.update(mediaOnScreen).set({ songsAgainAfter: new Date("2026-01-01") });
      await expect(store.waiting({ faces: false, songs: true })).resolves.toEqual(["one"]);
      await expect(store.find("one")).resolves.toMatchObject({ hasSongs: false });

      await store.putOff("one", "6:9:77", "faces");
      await expect(store.waiting({ faces: true, songs: false })).resolves.toEqual([]);
      await db.update(mediaItem).set({ externalId: "78" }).where(eq(mediaItem.id, "one"));
      await expect(store.waiting({ faces: true, songs: false })).resolves.toEqual(["one"]);
      await store.putOff("one", "6:9:78", "faces");
      await db.update(mediaOnScreen).set({ facesAgainAfter: new Date("2026-01-01") });
      await expect(store.waiting({ faces: true, songs: false })).resolves.toEqual(["one"]);
      await expect(store.find("one")).resolves.toMatchObject({ hasFaces: false });

      await db.update(library).set({ isStreamed: true });
      await expect(store.waiting({ faces: true, songs: true })).resolves.toEqual([]);
    },
    STARTING_THE_DATABASE_MS,
  );
});
