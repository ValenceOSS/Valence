import { countAffected } from "@ValenceDatabase/countAffected";
import { eq } from "drizzle-orm";
import { sentDownload } from "@ValenceRequests/db/Schema";
import type { RequestsDatabase } from "@ValenceRequests/db/RequestsDatabase";
import type {
  SentDownloadRecord,
  SentDownloadStore,
} from "@ValenceRequests/downloads/SentDownloadRecord";

type SentDownloadRow = typeof sentDownload.$inferSelect;

/**
 * Reads a row as the record everything else deals in, with its moments written as the contract
 * writes them.
 *
 * @param row - The row.
 * @returns The record.
 */
const asRecord = (row: SentDownloadRow): SentDownloadRecord => ({
  ...row,
  sentAt: row.sentAt.toISOString(),
  finishedAt: row.finishedAt?.toISOString() ?? null,
  startedAt: row.startedAt?.toISOString() ?? null,
  updatedAt: row.updatedAt.toISOString(),
});

/**
 * What Valence has handed to a download client, kept in the service's own schema so the queue
 * outlives a restart.
 *
 * @param db - The database.
 * @returns The store.
 */
const createDatabaseSentDownloadStore = (db: RequestsDatabase): SentDownloadStore => ({
  list: async () => (await db.select().from(sentDownload)).map(asRecord),

  find: async (id) => {
    const [row] = await db.select().from(sentDownload).where(eq(sentDownload.id, id));

    return row === undefined ? null : asRecord(row);
  },

  insert: async (record) => {
    await db.insert(sentDownload).values({
      ...record,
      sentAt: new Date(record.sentAt),
      finishedAt: record.finishedAt === null ? null : new Date(record.finishedAt),
      startedAt: record.startedAt === null ? null : new Date(record.startedAt),
      updatedAt: new Date(record.updatedAt),
    });
    const [row] = await db.select().from(sentDownload).where(eq(sentDownload.id, record.id));

    return row === undefined ? record : asRecord(row);
  },

  update: async (id, changes) => {
    const { sentAt, finishedAt, startedAt, updatedAt, ...rest } = changes;
    await db
      .update(sentDownload)
      .set({
        ...rest,
        ...(sentAt === undefined ? {} : { sentAt: new Date(sentAt) }),
        ...(finishedAt === undefined
          ? {}
          : { finishedAt: finishedAt === null ? null : new Date(finishedAt) }),
        ...(startedAt === undefined
          ? {}
          : { startedAt: startedAt === null ? null : new Date(startedAt) }),
        ...(updatedAt === undefined ? {} : { updatedAt: new Date(updatedAt) }),
      })
      .where(eq(sentDownload.id, id));
    const [row] = await db.select().from(sentDownload).where(eq(sentDownload.id, id));

    return row === undefined ? null : asRecord(row);
  },

  remove: async (id) =>
    countAffected(await db.delete(sentDownload).where(eq(sentDownload.id, id))) > 0,
});

export { createDatabaseSentDownloadStore };
