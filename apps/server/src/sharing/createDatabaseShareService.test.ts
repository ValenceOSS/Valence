import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "#dialect/aMigratedDatabase";
import { createDatabase } from "#dialect/createDatabase";
import { NOWHERE } from "#dialect/NOWHERE";
import { sqlAsPostgresQuotes } from "@ValenceServer/testing/sqlAsPostgresQuotes";
import {
  book,
  library,
  mediaItem,
  series,
  share,
  shareVisit,
  user,
  viewerProfile,
} from "#dialect/Schema";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import {
  columnsFor,
  createDatabaseShareService,
} from "@ValenceServer/sharing/createDatabaseShareService";

const STARTING_POSTGRES_MS = 60_000;

/**
 * A share service over a fresh database holding one account, one film and one link to it.
 *
 * @returns The service, the database under it and the link's id.
 */
const aSharedFilm = async () => {
  const db = await aMigratedDatabase();

  await db.insert(user).values({ id: "ada", name: "Ada", email: "ada@example.com" });
  await db.insert(library).values({ id: "films", name: "Films", kind: "movies", path: "/films" });
  await db.insert(mediaItem).values({
    id: "film",
    libraryId: "films",
    path: "/films/film.mkv",
    title: "The Film",
    sizeBytes: 1,
    modifiedAtMs: 1,
    container: "mkv",
    durationSeconds: 60,
    videoCodec: "h264",
    videoRange: "sdr",
    width: 1920,
    height: 1080,
    audioStreams: [],
    subtitleStreams: [],
  });

  const service = createDatabaseShareService(db);
  const made = await service.create("ada", { kind: "item", mediaId: "film" }, null);

  if (made === null) {
    throw new Error("The link was not made");
  }

  return { db, service, shareId: made.id };
};

/**
 * Builds the queries without running them. A pool connects at its first query and these never make
 * one, so the SQL can be read on a machine with no Postgres — which is what this is about, since the
 * fault was in the text of the query rather than in anything the database did with it.
 */
const asked = () => {
  const { db } = createDatabase(NOWHERE);

  const mine = sqlAsPostgresQuotes(
    db
      .select(columnsFor(db))
      .from(share)
      .leftJoin(mediaItem, eq(mediaItem.id, share.mediaItemId))
      .leftJoin(series, eq(series.id, share.seriesId))
      .leftJoin(book, eq(book.id, share.bookId))
      .where(eq(share.createdBy, "ada"))
      .toSQL().sql,
  );

  const everybody = sqlAsPostgresQuotes(
    db
      .select({ ...columnsFor(db), createdByName: user.name })
      .from(share)
      .innerJoin(user, eq(user.id, share.createdBy))
      .leftJoin(mediaItem, eq(mediaItem.id, share.mediaItemId))
      .leftJoin(series, eq(series.id, share.seriesId))
      .leftJoin(book, eq(book.id, share.bookId))
      .toSQL().sql,
  );

  return { mine, everybody };
};

describe("counting how far a link has been used", () => {
  it("correlates the count to the share outside it, in a query over one table", () => {
    expect(asked().mine).toContain('"share"."id"');
  });

  it("does the same in a query that joins, so both listings agree", () => {
    expect(asked().everybody).toContain('"share"."id"');
  });

  it("never compares the visit’s own columns to each other, which counts nothing at all", () => {
    const { mine, everybody } = asked();

    expect(mine).not.toMatch(/where "shareId" = "id"/);
    expect(everybody).not.toMatch(/where "shareId" = "id"/);
  });
});

describe("reading what a link points at", () => {
  it("reaches every kind of subject from one query, since a listing holds any of them", () => {
    const { mine } = asked();

    expect(mine).toContain('left join "media_item"');
    expect(mine).toContain('left join "series"');
    expect(mine).toContain('left join "book"');
  });

  it("joins them for everybody’s links too, which is the longer list of the two", () => {
    const { everybody } = asked();

    expect(everybody).toContain('left join "media_item"');
    expect(everybody).toContain('left join "series"');
  });
});

describe("the poster a link is shown with", () => {
  it(
    "is a film’s own, and a programme’s from one of its episodes, when made and when listed",
    async () => {
      const { db, service } = await aSharedFilm();

      await db
        .insert(library)
        .values({ id: "telly", name: "Telly", kind: "shows", path: "/telly" });
      await db
        .insert(series)
        .values({ id: "show", libraryId: "telly", key: "show", title: "Show" });
      await db.insert(mediaItem).values([
        { ...aMediaItemRow("e2", "telly"), seriesId: "show", seasonNumber: 1, episodeNumber: 2 },
        { ...aMediaItemRow("e1", "telly"), seriesId: "show", seasonNumber: 1, episodeNumber: 1 },
      ]);

      const made = await service.create("ada", { kind: "series", seriesId: "show" }, null);

      expect(made?.artworkMediaId).toBe("e1");

      const mine = await service.list("ada", null);
      const everybody = await service.listEverybody();

      expect(mine.map((one) => one.artworkMediaId).sort()).toEqual(["e1", "film"]);
      expect(everybody.map((one) => one.artworkMediaId).sort()).toEqual(["e1", "film"]);
    },
    STARTING_POSTGRES_MS,
  );
});

describe("ending a link", () => {
  it(
    "ends a link of one’s own, and not somebody else’s",
    async () => {
      const { service, shareId } = await aSharedFilm();

      await expect(service.revoke("grace", shareId, null)).resolves.toBe(false);
      await expect(service.revoke("ada", shareId, null)).resolves.toBe(true);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "tells an administrator whose link they ended and what it pointed at, the first time only",
    async () => {
      const { service, shareId } = await aSharedFilm();

      await expect(service.revokeAnybody(shareId)).resolves.toEqual({
        createdBy: "ada",
        createdByProfileId: null,
        title: "The Film",
      });
      await expect(service.revokeAnybody(shareId)).resolves.toBeNull();
      await expect(service.revokeAnybody("missing")).resolves.toBeNull();
    },
    STARTING_POSTGRES_MS,
  );
});

describe("joining through a link", () => {
  it(
    "keeps one visit for somebody who comes back, moving only when they were last seen",
    async () => {
      const { db, service, shareId } = await aSharedFilm();

      await service.join(shareId, "grace");
      const [first] = await db.select().from(shareVisit);
      await service.join(shareId, "grace");
      const visits = await db.select().from(shareVisit);

      expect(visits).toHaveLength(1);
      expect(visits[0]?.id).toBe(first?.id);
      expect(visits[0]?.firstSeenAt).toEqual(first?.firstSeenAt);
      await expect(service.hasJoined(shareId, "grace")).resolves.toBe(true);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "lets in no more people than the cap, however many arrive at once",
    async () => {
      const { service, shareId } = await aSharedFilm();

      const answers = await Promise.all(
        ["a", "b", "c", "d", "e"].map((joiner) => service.join(shareId, joiner, 1)),
      );

      expect(answers.filter((admitted) => admitted)).toHaveLength(1);
      await expect(service.join(shareId, "a", 1)).resolves.toBe(true);
    },
    STARTING_POSTGRES_MS,
  );
});

describe("the token a link travels as", () => {
  it(
    "opens the link, but is stored only as a hash and shown in no listing",
    async () => {
      const { db, service } = await aSharedFilm();
      const made = await service.create("ada", { kind: "item", mediaId: "film" }, null);
      const token = made?.token ?? "";
      const kept = JSON.stringify([
        await db.select().from(share),
        await service.list("ada", null),
        await service.listEverybody(),
      ]);

      expect(token).not.toBe("");
      expect(kept).not.toContain(token);
      await expect(service.resolve(token)).resolves.toMatchObject({
        id: made?.id,
        createdByName: "Ada",
        mediaId: "film",
        title: "The Film",
      });
      await expect(service.resolve("not-a-real-token")).resolves.toBeNull();
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "is made for nothing that is not there, whether a film, a programme or a book",
    async () => {
      const { db, service } = await aSharedFilm();

      await expect(
        service.create("ada", { kind: "item", mediaId: "missing" }, null),
      ).resolves.toBeNull();
      await expect(
        service.create("ada", { kind: "series", seriesId: "missing" }, null),
      ).resolves.toBeNull();
      await expect(
        service.create("ada", { kind: "book", bookId: "missing" }, null),
      ).resolves.toBeNull();
      expect(await db.select().from(share)).toHaveLength(1);
    },
    STARTING_POSTGRES_MS,
  );
});

describe("listing the links somebody handed out", () => {
  it(
    "keeps to their own, and to one profile’s where asked to, when listing and when ending",
    async () => {
      const { db, service, shareId } = await aSharedFilm();
      const film = { kind: "item", mediaId: "film" } as const;

      await db.insert(user).values({ id: "grace", name: "Grace", email: "grace@example.com" });
      await db.insert(viewerProfile).values([
        { id: "child", userId: "ada", name: "Child", colour: "pink" },
        { id: "owner", userId: "ada", name: "Ada", colour: "blue" },
      ]);

      const theirs = await service.create("grace", film, null);
      const childs = await service.create("ada", film, "child");
      const owners = await service.create("ada", film, "owner");

      expect((await service.list("grace", null)).map((one) => one.id)).toEqual([theirs?.id]);
      expect((await service.list("ada", null)).map((one) => one.id).sort()).toEqual(
        [shareId, childs?.id, owners?.id].sort(),
      );
      expect((await service.list("ada", "child")).map((one) => one.id)).toEqual([childs?.id]);

      await expect(service.revoke("ada", owners?.id ?? "", "child")).resolves.toBe(false);
      await expect(service.revoke("ada", childs?.id ?? "", "child")).resolves.toBe(true);
      expect(
        (await service.list("ada", null)).filter((one) => one.isRevoked).map((one) => one.id),
      ).toEqual([childs?.id]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "says a link is spent once it has expired or its views are used up, and not before",
    async () => {
      const { service, shareId } = await aSharedFilm();
      const film = { kind: "item", mediaId: "film" } as const;
      const expired = await service.create(
        "ada",
        { ...film, expiresAt: "2020-01-01T00:00:00.000Z" },
        null,
      );
      const capped = await service.create("ada", { ...film, viewCap: 2 }, null);

      await service.join(shareId, "grace");
      await service.join(capped?.id ?? "", "grace");

      const spent = async () =>
        (await service.list("ada", null)).filter((one) => one.isSpent).map((one) => one.id);

      expect(await spent()).toEqual([expired?.id]);

      await service.join(capped?.id ?? "", "alan");

      expect((await spent()).sort()).toEqual([expired?.id, capped?.id].sort());
    },
    STARTING_POSTGRES_MS,
  );
});
