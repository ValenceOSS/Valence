import { describe, expect, it } from "vitest";
import { book } from "@ValenceServer/db/Schema";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { createDatabaseBookStandings } from "@ValenceServer/books/standings/createDatabaseBookStandings";

const STARTING_POSTGRES_MS = 60_000;

const BOOK_ID = "00000000-0000-4000-8000-0000000000b0";

const aShelf = async () => {
  const { db } = await aHousehold();

  await db.insert(book).values({
    id: BOOK_ID,
    libraryId: "films",
    path: "/films/book.m4b",
    title: "A Book",
    layout: "reflow",
    direction: "leftToRight",
  });

  return createDatabaseBookStandings(db);
};

describe("createDatabaseBookStandings", { timeout: STARTING_POSTGRES_MS }, () => {
  it("keeps a book put aside for later, with why and how far in", async () => {
    const standings = await aShelf();

    await standings.save("pat", BOOK_ID, { status: "paused", note: "later", droppedAt: 0.4 });

    await expect(standings.list("pat")).resolves.toMatchObject([
      { bookId: BOOK_ID, status: "paused", note: "later", droppedAt: 0.4 },
    ]);
  });

  it("keeps one standing for a book, the latest, and to the profile that set it alone", async () => {
    const standings = await aShelf();

    await standings.save("pat", BOOK_ID, { status: "paused", note: null, droppedAt: null });
    await standings.save("pat", BOOK_ID, { status: "finished", note: null, droppedAt: null });

    await expect(standings.list("pat")).resolves.toMatchObject([{ status: "finished" }]);
    await expect(standings.list("sam")).resolves.toEqual([]);
  });

  it("forgets a standing, so the book is back where its progress puts it", async () => {
    const standings = await aShelf();

    await standings.save("pat", BOOK_ID, { status: "dismissed", note: null, droppedAt: null });
    await standings.forget("pat", BOOK_ID);

    await expect(standings.list("pat")).resolves.toEqual([]);
  });
});
