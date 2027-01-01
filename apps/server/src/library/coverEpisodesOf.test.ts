import { describe, expect, it } from "vitest";
import { library, mediaItem, series } from "@ValenceServer/db/Schema";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import { coverEpisodesOf } from "@ValenceServer/library/coverEpisodesOf";

const STARTING_POSTGRES_MS = 60_000;

describe("coverEpisodesOf", { timeout: STARTING_POSTGRES_MS }, () => {
  it("picks the first episode with a poster, or the first at all where none has one", async () => {
    const { db } = await aHousehold();

    await db.insert(library).values({ id: "telly", name: "Telly", kind: "shows", path: "/telly" });
    await db.insert(series).values([
      { id: "drawn", libraryId: "telly", key: "drawn", title: "Drawn" },
      { id: "bare", libraryId: "telly", key: "bare", title: "Bare" },
    ]);
    await db.insert(mediaItem).values([
      {
        ...aMediaItemRow("d2", "telly"),
        seriesId: "drawn",
        seasonNumber: 1,
        episodeNumber: 2,
        posterUrl: "/p.jpg",
      },
      { ...aMediaItemRow("d1", "telly"), seriesId: "drawn", seasonNumber: 1, episodeNumber: 1 },
      { ...aMediaItemRow("b2", "telly"), seriesId: "bare", seasonNumber: 1, episodeNumber: 2 },
      { ...aMediaItemRow("b1", "telly"), seriesId: "bare", seasonNumber: 1, episodeNumber: 1 },
    ]);

    const covers = await coverEpisodesOf(db, ["drawn", "bare", "gone"]);

    expect(covers.get("drawn")).toBe("d2");
    expect(covers.get("bare")).toBe("b1");
    expect(covers.has("gone")).toBe(false);
  });

  it("puts an unnumbered episode after the numbered ones, whichever database it is", async () => {
    const { db } = await aHousehold();

    await db.insert(library).values({ id: "telly", name: "Telly", kind: "shows", path: "/telly" });
    await db.insert(series).values({ id: "show", libraryId: "telly", key: "show", title: "Show" });
    await db.insert(mediaItem).values([
      { ...aMediaItemRow("extra", "telly"), seriesId: "show" },
      { ...aMediaItemRow("first", "telly"), seriesId: "show", seasonNumber: 1, episodeNumber: 1 },
    ]);

    const covers = await coverEpisodesOf(db, ["show"]);

    expect(covers.get("show")).toBe("first");
  });

  it("asks nothing for no programmes", async () => {
    const { db } = await aHousehold();

    await expect(coverEpisodesOf(db, [])).resolves.toEqual(new Map());
  });
});
