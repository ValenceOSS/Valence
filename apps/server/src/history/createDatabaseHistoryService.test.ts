import { describe, expect, it } from "vitest";
import {
  library,
  libraryBlock,
  mediaItem,
  series,
  watchHistory,
  watchTally,
} from "@ValenceServer/db/Schema";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { createDatabaseHistoryService } from "@ValenceServer/history/createDatabaseHistoryService";

const STARTING_POSTGRES_MS = 60_000;

const EVENING = new Date("2026-09-30T20:00:00.000Z");

const LATER = new Date("2026-09-30T20:30:00.000Z");

const NEXT_DAY = new Date("2026-10-01T20:00:00.000Z");

describe("createDatabaseHistoryService", { timeout: STARTING_POSTGRES_MS }, () => {
  it("hands back the viewing it opened, as it was stored", async () => {
    const { db } = await aHousehold();
    const history = createDatabaseHistoryService(db);

    const opened = await history.record("pat", "film", {
      at: EVENING,
      secondsWatched: 600,
      isFinished: false,
    });
    const [stored] = await history.list({ kind: "server" }, "pat");

    expect(opened).toEqual({
      id: stored?.id,
      mediaItemId: "film",
      title: null,
      seriesTitle: null,
      seriesId: null,
      seasonNumber: null,
      episodeNumber: null,
      startedAt: EVENING.toISOString(),
      lastWatchedAt: EVENING.toISOString(),
      secondsWatched: 600,
      isFinished: false,
    });
  });

  it("hands back the viewing it carried on, as it now stands", async () => {
    const { db } = await aHousehold();
    const history = createDatabaseHistoryService(db);
    const opened = await history.record("pat", "film", {
      at: EVENING,
      secondsWatched: 600,
      isFinished: false,
    });

    await expect(
      history.record("pat", "film", { at: LATER, secondsWatched: 300, isFinished: true }),
    ).resolves.toEqual({
      id: opened?.id,
      mediaItemId: "film",
      title: null,
      seriesTitle: null,
      seriesId: null,
      seasonNumber: null,
      episodeNumber: null,
      startedAt: EVENING.toISOString(),
      lastWatchedAt: LATER.toISOString(),
      secondsWatched: 900,
      isFinished: true,
    });
  });

  it("hands back nothing for a glance too short to remember", async () => {
    const { db } = await aHousehold();

    await expect(
      createDatabaseHistoryService(db).record("pat", "film", {
        at: EVENING,
        secondsWatched: 5,
        isFinished: false,
      }),
    ).resolves.toBeNull();
  });

  it("says whether a viewing was forgotten, and counts what was pruned or cleared", async () => {
    const { db } = await aHousehold();
    const history = createDatabaseHistoryService(db);
    const seen = { secondsWatched: 600, isFinished: false };
    const first = await history.record("pat", "film", { ...seen, at: EVENING });

    await history.record("pat", "film", { ...seen, at: NEXT_DAY });
    await history.record("sam", "film", { ...seen, at: EVENING });
    await history.record("sam", "film", { ...seen, at: NEXT_DAY });

    await expect(history.forget("pat", first?.id ?? "")).resolves.toBe(true);
    await expect(history.forget("pat", first?.id ?? "")).resolves.toBe(false);
    await expect(history.prune(LATER)).resolves.toBe(1);
    await expect(history.forgetAll("sam")).resolves.toBe(1);
    await expect(history.forgetAll("pat")).resolves.toBe(1);
  });

  it("lists an episode with its season and episode", async () => {
    const { db, viewer } = await aHousehold();
    const history = createDatabaseHistoryService(db);

    await db.insert(library).values({ id: "telly", name: "Telly", kind: "shows", path: "/telly" });
    await db.insert(mediaItem).values({
      ...aMediaItemRow("one", "telly"),
      seriesTitle: "Severance",
      seasonNumber: 2,
      episodeNumber: 4,
    });
    await history.record("pat", "one", { secondsWatched: 600, isFinished: false, at: EVENING });

    const [listed] = await history.list(viewer, "pat");

    expect(listed).toMatchObject({ seriesTitle: "Severance", seasonNumber: 2, episodeNumber: 4 });
  });

  it("forgets every episode of a series by one of them, and a film by itself, for one profile", async () => {
    const { db, viewer } = await aHousehold();
    const history = createDatabaseHistoryService(db);
    const seen = { secondsWatched: 600, isFinished: true, at: EVENING };

    await db.insert(library).values({ id: "telly", name: "Telly", kind: "shows", path: "/telly" });
    await db.insert(mediaItem).values([
      { ...aMediaItemRow("one", "telly"), seriesTitle: "Severance" },
      { ...aMediaItemRow("two", "telly"), seriesTitle: "Severance" },
      { ...aMediaItemRow("other", "telly"), seriesTitle: "Slow Horses" },
    ]);

    for (const mediaItemId of ["one", "two", "other", "film"]) {
      await history.record("pat", mediaItemId, seen);
    }

    await history.record("sam", "one", seen);

    await expect(history.forgetTitle("pat", "two")).resolves.toBe(2);
    await expect(history.forgetTitle("pat", "film")).resolves.toBe(1);
    expect((await history.list(viewer, "pat")).map((one) => one.mediaItemId)).toEqual(["other"]);
    expect((await history.list(viewer, "sam")).map((one) => one.mediaItemId)).toEqual(["one"]);
  });

  it("keeps every imported viewing however old, so history brought across survives the prune", async () => {
    const { db } = await aHousehold();
    const history = createDatabaseHistoryService(db);

    await db.insert(watchHistory).values({
      id: "imported",
      profileId: "sam",
      mediaItemId: "film",
      startedAt: EVENING,
      lastWatchedAt: EVENING,
      secondsWatched: 600,
      isFinished: true,
      importedFrom: "jellyfin",
      importKey: "jellyfin:sam:film:1",
    });
    await history.record("pat", "film", { at: EVENING, secondsWatched: 600, isFinished: false });

    await expect(history.prune(NEXT_DAY)).resolves.toBe(1);
    expect((await history.list({ kind: "server" }, "sam")).map((one) => one.id)).toEqual([
      "imported",
    ]);
  });

  it("sums up one profile’s viewings, leaving out extras", async () => {
    const { db, viewer } = await aHousehold();
    const history = createDatabaseHistoryService(db);
    const seen = { secondsWatched: 600, isFinished: true, at: EVENING };

    await db.insert(library).values({ id: "telly", name: "Telly", kind: "shows", path: "/telly" });
    await db
      .insert(series)
      .values({ id: "show", libraryId: "telly", key: "show", title: "A Show" });
    await db.insert(mediaItem).values([
      { ...aMediaItemRow("one", "telly"), seriesId: "show", genres: ["Comedy"] },
      { ...aMediaItemRow("two", "telly"), seriesId: "show", genres: ["Comedy"] },
      { ...aMediaItemRow("trailer", "films"), parentId: "film", extraKind: "trailer" },
    ]);

    for (const mediaItemId of ["one", "two", "film", "trailer"]) {
      await history.record("pat", mediaItemId, seen);
    }

    await history.record("sam", "one", seen);

    await expect(history.summarise(viewer, "pat", null)).resolves.toEqual({
      secondsWatched: 1800,
      filmsFinished: 1,
      episodesFinished: 2,
      showsWatched: 1,
    });
  });

  it("keeps pruned viewings as a tally, which all time still counts and a range does not", async () => {
    const { db, viewer } = await aHousehold();
    const history = createDatabaseHistoryService(db);

    await history.record("pat", "film", { at: EVENING, secondsWatched: 600, isFinished: true });
    await history.prune(NEXT_DAY);
    await history.record("pat", "film", { at: NEXT_DAY, secondsWatched: 300, isFinished: true });
    await history.prune(new Date(NEXT_DAY.getTime() + 60_000));

    expect(await history.list(viewer, "pat")).toEqual([]);
    expect(await db.select().from(watchTally)).toEqual([
      { profileId: "pat", mediaItemId: "film", secondsWatched: 900, timesFinished: 2 },
    ]);
    await expect(history.summarise(viewer, "pat", null)).resolves.toMatchObject({
      secondsWatched: 900,
      filmsFinished: 2,
    });
    await expect(history.summarise(viewer, "pat", EVENING)).resolves.toMatchObject({
      secondsWatched: 0,
    });
  });

  it("forgets the tally along with the history, for one title or for everything", async () => {
    const { db } = await aHousehold();
    const history = createDatabaseHistoryService(db);

    await history.record("pat", "film", { at: EVENING, secondsWatched: 600, isFinished: true });
    await history.record("sam", "film", { at: EVENING, secondsWatched: 600, isFinished: true });
    await history.prune(NEXT_DAY);

    await history.forgetTitle("pat", "film");

    expect((await db.select().from(watchTally)).map((one) => one.profileId)).toEqual(["sam"]);

    await history.forgetAll("sam");

    expect(await db.select().from(watchTally)).toEqual([]);
  });

  it("leaves what the account may no longer reach out of the list and the summary, tally included", async () => {
    const { db } = await aHousehold();
    const history = createDatabaseHistoryService(db);
    const seen = { secondsWatched: 600, isFinished: true };
    const member = {
      kind: "account",
      accountId: "account",
      profileId: "pat",
      isAdministrator: false,
    } as const;

    await db.insert(library).values({ id: "telly", name: "Telly", kind: "shows", path: "/telly" });
    await db.insert(mediaItem).values(aMediaItemRow("one", "telly"));
    await history.record("pat", "film", { ...seen, at: EVENING });
    await history.prune(LATER);
    await history.record("pat", "film", { ...seen, at: NEXT_DAY });
    await history.record("pat", "one", { ...seen, at: NEXT_DAY });

    expect((await history.summarise(member, "pat", null)).secondsWatched).toBe(1800);

    await db.insert(libraryBlock).values({ userId: "account", libraryId: "films" });

    expect((await history.list(member, "pat")).map((one) => one.mediaItemId)).toEqual(["one"]);
    expect((await history.summarise(member, "pat", null)).secondsWatched).toBe(600);
  });

  it("lists one profile’s viewings only, most recent first and a page at a time", async () => {
    const { db, viewer } = await aHousehold();
    const history = createDatabaseHistoryService(db);
    const seen = { secondsWatched: 600, isFinished: false };

    await db
      .insert(mediaItem)
      .values([aMediaItemRow("second", "films"), aMediaItemRow("third", "films")]);
    await history.record("pat", "second", { ...seen, at: LATER });
    await history.record("pat", "third", { ...seen, at: NEXT_DAY });
    await history.record("pat", "film", { ...seen, at: EVENING });
    await history.record("sam", "film", { ...seen, at: NEXT_DAY });

    const first = await history.list(viewer, "pat", { limit: 2 });
    const rest = await history.list(viewer, "pat", { limit: 2, offset: 2 });

    expect(first.map((one) => one.mediaItemId)).toEqual(["third", "second"]);
    expect(rest.map((one) => one.mediaItemId)).toEqual(["film"]);
  });

  it("forgets no viewing of another profile, whether asked for one or for all", async () => {
    const { db, viewer } = await aHousehold();
    const history = createDatabaseHistoryService(db);
    const seen = { secondsWatched: 600, isFinished: false, at: EVENING };
    const theirs = await history.record("sam", "film", seen);

    await history.record("pat", "film", seen);

    await expect(history.forget("pat", theirs?.id ?? "")).resolves.toBe(false);
    await expect(history.forgetAll("pat")).resolves.toBe(1);
    expect(await history.list(viewer, "pat")).toEqual([]);
    expect((await history.list(viewer, "sam")).map((one) => one.id)).toEqual([theirs?.id]);
  });
});
