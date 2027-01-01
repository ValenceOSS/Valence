import { describe, expect, it } from "vitest";
import { book, mediaItem, series, viewerProfile } from "@ValenceServer/db/Schema";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import { createDatabaseRatingService } from "@ValenceServer/ratings/createDatabaseRatingService";

const STARTING_POSTGRES_MS = 60_000;

describe("createDatabaseRatingService", { timeout: STARTING_POSTGRES_MS }, () => {
  it("changes a rating given again rather than adding a second", async () => {
    const { db } = await aHousehold();
    const ratings = createDatabaseRatingService(db);

    await ratings.set("pat", { mediaId: "film" }, 3);
    await ratings.set("pat", { mediaId: "film" }, 5);
    await ratings.set("pat", { mediaId: "film" }, 5);

    const listed = await ratings.list("pat");

    expect(listed).toHaveLength(1);
    expect(listed[0]?.stars).toBe(5);
  });

  it("keeps each profile its own rating of the same thing", async () => {
    const { db } = await aHousehold();
    const ratings = createDatabaseRatingService(db);

    await ratings.set("pat", { mediaId: "film" }, 2);
    await ratings.set("sam", { mediaId: "film" }, 4);

    await expect(ratings.household({ mediaId: "film" })).resolves.toEqual({
      average: 3,
      count: 2,
    });
  });

  it("clears a profile’s own rating, and leaves everybody else’s", async () => {
    const { db } = await aHousehold();
    const ratings = createDatabaseRatingService(db);

    await ratings.set("pat", { mediaId: "film" }, 2);
    await ratings.set("sam", { mediaId: "film" }, 4);
    await ratings.clear("pat", { mediaId: "film" });

    await expect(ratings.list("pat")).resolves.toEqual([]);
    await expect(ratings.list("sam")).resolves.toMatchObject([{ mediaId: "film", stars: 4 }]);
    await expect(ratings.household({ mediaId: "film" })).resolves.toEqual({ average: 4, count: 1 });
  });

  it("averages what the household gave a film, a series and a book, each on its own", async () => {
    const { db } = await aHousehold();
    const ratings = createDatabaseRatingService(db);

    await db
      .insert(viewerProfile)
      .values({ id: "alex", userId: "account", name: "Alex", colour: "green" });
    await db.insert(mediaItem).values(aMediaItemRow("unrated", "films"));
    await db.insert(series).values({ id: "show", libraryId: "films", key: "show", title: "Show" });
    await db.insert(book).values({
      id: "book",
      libraryId: "films",
      path: "/films/book",
      title: "Book",
      layout: "reflow",
      direction: "leftToRight",
    });
    await ratings.set("pat", { mediaId: "film" }, 5);
    await ratings.set("sam", { mediaId: "film" }, 4);
    await ratings.set("alex", { mediaId: "film" }, 4);
    await ratings.set("pat", { seriesId: "show" }, 5);
    await ratings.set("sam", { seriesId: "show" }, 2);
    await ratings.set("pat", { bookId: "book" }, 1);

    await expect(ratings.household({ mediaId: "film" })).resolves.toEqual({
      average: 4.3,
      count: 3,
    });
    await expect(ratings.household({ seriesId: "show" })).resolves.toEqual({
      average: 3.5,
      count: 2,
    });
    await expect(ratings.household({ bookId: "book" })).resolves.toEqual({ average: 1, count: 1 });
    await expect(ratings.household({ mediaId: "unrated" })).resolves.toEqual({
      average: null,
      count: 0,
    });
    await expect(ratings.householdForItems(["film", "unrated"])).resolves.toEqual(
      new Map([["film", { average: 4.3, count: 3 }]]),
    );
  });
});
