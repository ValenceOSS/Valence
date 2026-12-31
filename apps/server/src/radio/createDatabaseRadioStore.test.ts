import { describe, expect, it } from "vitest";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { createDatabaseRadioStore } from "@ValenceServer/radio/createDatabaseRadioStore";
import type { RadioStation } from "@ValenceContracts/schemas/RadioStation";

const STARTING_POSTGRES_MS = 60_000;

const STATION: RadioStation = {
  key: "rb:1",
  name: "Jazz FM",
  streamUrl: "https://example.test/jazz",
  logoUrl: null,
  defaultLogoUrl: null,
  iconScope: null,
  country: "GB",
  tags: ["jazz", "smooth"],
  codec: "MP3",
  bitrate: 128,
  isFavourite: false,
  isOwn: false,
  playedAt: null,
};

describe("createDatabaseRadioStore", () => {
  it(
    "keeps a profile’s stations, what is said of them changing only where told",
    async () => {
      const { db } = await aHousehold();
      const store = createDatabaseRadioStore(db);

      await store.keep("pat", STATION, { isFavourite: true });
      await store.keep("pat", { ...STATION, name: "Jazz FM UK", tags: [] }, { isPlayed: true });

      const [kept, ...rest] = await store.list("pat");

      expect(rest).toEqual([]);
      expect(kept).toMatchObject({
        key: "rb:1",
        name: "Jazz FM UK",
        tags: [],
        codec: null,
        bitrate: null,
        isFavourite: true,
        isOwn: false,
      });
      expect(kept?.playedAt).not.toBeNull();
      expect(await store.list("sam")).toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps a station somebody added of their own, and forgets one when asked",
    async () => {
      const { db } = await aHousehold();
      const store = createDatabaseRadioStore(db);

      await store.keep("pat", { ...STATION, key: "own:1" }, { isOwn: true });

      expect(await store.list("pat")).toEqual([
        expect.objectContaining({ key: "own:1", isOwn: true, isFavourite: false, playedAt: null }),
      ]);

      await store.forget("pat", "own:1");

      expect(await store.list("pat")).toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "gives a station an icon for everyone or for one profile, the profile’s own drawn first",
    async () => {
      const { db } = await aHousehold();
      const store = createDatabaseRadioStore(db);

      await store.setIcon(null, "rb:1", { url: "https://example.test/everyone.png" });
      expect(await store.setIcon("pat", "rb:1", { pictureName: "a-1.png" })).toBeNull();

      expect((await store.iconsFor("pat", ["rb:1"])).get("rb:1")).toEqual({
        scope: "mine",
        url: null,
        pictureName: "a-1.png",
      });
      expect((await store.iconsFor("sam", ["rb:1"])).get("rb:1")).toMatchObject({
        scope: "everyone",
        url: "https://example.test/everyone.png",
      });

      expect(await store.dropIcon("pat", "rb:1")).toBe("a-1.png");
      expect((await store.iconsFor("pat", ["rb:1"])).get("rb:1")?.scope).toBe("everyone");
    },
    STARTING_POSTGRES_MS,
  );
});
