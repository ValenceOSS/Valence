import { describe, expect, it } from "vitest";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { createDatabaseAudiobookPreferenceStore } from "@ValenceServer/books/discover/createDatabaseAudiobookPreferenceStore";

const STARTING_POSTGRES_MS = 60_000;

describe("createDatabaseAudiobookPreferenceStore", () => {
  it(
    "keeps what each profile follows and hides, each once, until let go",
    async () => {
      const { db } = await aHousehold();
      const store = createDatabaseAudiobookPreferenceStore(db);

      await store.follow("pat", { kind: "series", key: "S1", name: "Mistborn" });
      await store.follow("pat", { kind: "series", key: "S1", name: "Mistborn Saga" });
      await store.follow("pat", { kind: "author", key: "Robin Hobb", name: "Robin Hobb" });
      await store.hide("pat", { kind: "genre", key: "romance", name: "Romance" });
      await store.hide("pat", { kind: "book", key: "B1", name: "A Book" });
      await store.follow("sam", { kind: "series", key: "S2", name: "Other" });

      const pat = await store.read("pat");

      expect(pat.follows).toEqual(
        expect.arrayContaining([
          { kind: "series", key: "S1", name: "Mistborn Saga" },
          { kind: "author", key: "Robin Hobb", name: "Robin Hobb" },
        ]),
      );
      expect(pat.follows).toHaveLength(2);
      expect(pat.hidden).toHaveLength(2);

      await store.unfollow("pat", "author", "Robin Hobb");
      await store.unhide("pat", "book", "B1");

      expect(await store.read("pat")).toEqual({
        follows: [{ kind: "series", key: "S1", name: "Mistborn Saga" }],
        hidden: [{ kind: "genre", key: "romance", name: "Romance" }],
      });
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "lists every followed series once, whoever follows it",
    async () => {
      const { db } = await aHousehold();
      const store = createDatabaseAudiobookPreferenceStore(db);

      await store.follow("pat", { kind: "series", key: "S1", name: "Mistborn" });
      await store.follow("sam", { kind: "series", key: "S1", name: "Mistborn" });
      await store.follow("sam", { kind: "author", key: "A", name: "A" });

      expect(await store.followedSeries()).toEqual([{ seriesAsin: "S1", name: "Mistborn" }]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "remembers the books seen in a series and when each comes out",
    async () => {
      const { db } = await aHousehold();
      const store = createDatabaseAudiobookPreferenceStore(db);

      await store.see("S1", []);

      expect((await store.seen("S1")).size).toBe(0);

      await store.see("S1", [
        { asin: "B1", releaseDate: "2020-01-01" },
        { asin: "B2", releaseDate: null },
      ]);
      await store.see("S1", [{ asin: "B2", releaseDate: "2027-01-01" }]);

      expect(await store.seen("S1")).toEqual(
        new Map([
          ["B1", "2020-01-01"],
          ["B2", "2027-01-01"],
        ]),
      );
    },
    STARTING_POSTGRES_MS,
  );
});
