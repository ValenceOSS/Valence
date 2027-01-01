import { count, eq, inArray } from "drizzle-orm";
import { incoming } from "@ValenceDatabase/incoming";
import { upsert } from "@ValenceDatabase/upsert";
import { annasBook } from "@ValenceRequests/db/Schema";
import { annasBookMatches } from "@ValenceRequests/db/annasBookMatches";
import { searchWordsOf } from "@ValenceRequests/annas/searchWordsOf";
import type { RequestsDatabase } from "@ValenceRequests/db/RequestsDatabase";
import type { AnnasBookRecord } from "@ValenceRequests/annas/AnnasBookRecord";

const MOST_WORDS = 12;

/**
 * Anna's Archive's books as this service keeps them, to be searched without asking Anna's Archive:
 * kept a batch at a time, each found again by its md5, and searched by the words of its title and
 * author.
 *
 * @param db - The database.
 * @returns The store.
 */
const createDatabaseAnnasBookStore = (db: RequestsDatabase) => ({
  keep: async (books: readonly AnnasBookRecord[]): Promise<void> => {
    if (books.length === 0) {
      return;
    }

    await upsert(db, annasBook, {
      values: [...books],
      target: annasBook.md5,
      set: {
        title: incoming(annasBook.title),
        author: incoming(annasBook.author),
        language: incoming(annasBook.language),
        extension: incoming(annasBook.extension),
        sizeBytes: incoming(annasBook.sizeBytes),
        year: incoming(annasBook.year),
        coverUrl: incoming(annasBook.coverUrl),
        torrentGroup: incoming(annasBook.torrentGroup),
        torrent: incoming(annasBook.torrent),
        fileInTorrent: incoming(annasBook.fileInTorrent),
        searchKey: incoming(annasBook.searchKey),
      },
    });
  },

  find: async (md5: string): Promise<AnnasBookRecord | null> => {
    const [row] = await db.select().from(annasBook).where(eq(annasBook.md5, md5)).limit(1);

    return row ?? null;
  },

  findMany: async (md5s: readonly string[]): Promise<AnnasBookRecord[]> =>
    md5s.length === 0
      ? []
      : db
          .select()
          .from(annasBook)
          .where(inArray(annasBook.md5, [...md5s])),

  count: async (): Promise<number> => {
    const [counted] = await db.select({ books: count() }).from(annasBook);

    return Number(counted?.books ?? 0);
  },

  search: async (query: string, limit: number): Promise<AnnasBookRecord[]> => {
    const words = searchWordsOf(query).split(" ").filter(Boolean).slice(0, MOST_WORDS);

    if (words.length === 0) {
      return [];
    }

    const matches = annasBookMatches(words);

    return db.select().from(annasBook).where(matches.where).orderBy(matches.order).limit(limit);
  },
});

type AnnasBookStore = ReturnType<typeof createDatabaseAnnasBookStore>;

export type { AnnasBookStore };

export { createDatabaseAnnasBookStore };
