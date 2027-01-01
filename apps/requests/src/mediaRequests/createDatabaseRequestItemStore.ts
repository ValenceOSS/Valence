import { countAffected } from "@ValenceDatabase/countAffected";
import { eq, inArray } from "drizzle-orm";
import { requestItem } from "@ValenceRequests/db/Schema";
import type { RequestsDatabase } from "@ValenceRequests/db/RequestsDatabase";
import type {
  RequestItemRecord,
  RequestItemStore,
} from "@ValenceRequests/mediaRequests/RequestItemRecord";

type RequestItemRow = typeof requestItem.$inferSelect;

const ROWS_AT_ONCE = 500;

/**
 * Reads a row as the record everything else deals in, with its moments written as the contract
 * writes them.
 *
 * @param row - The row.
 * @returns The record.
 */
const asRecord = (row: RequestItemRow): RequestItemRecord => ({
  ...row,
  lastSearchedAt: row.lastSearchedAt?.toISOString() ?? null,
  updatedAt: row.updatedAt.toISOString(),
});

/**
 * Writes a record as the row it is kept as.
 *
 * @param record - The record.
 * @returns The row.
 */
const asRow = (record: RequestItemRecord): typeof requestItem.$inferInsert => ({
  ...record,
  lastSearchedAt: record.lastSearchedAt === null ? null : new Date(record.lastSearchedAt),
  updatedAt: new Date(record.updatedAt),
});

/**
 * Writes changes to a record as the changes to its row.
 *
 * @param changes - The changes.
 * @returns What to set.
 */
const asRowChanges = ({
  lastSearchedAt,
  updatedAt,
  ...rest
}: Partial<Omit<RequestItemRecord, "id">>): Partial<typeof requestItem.$inferInsert> => ({
  ...rest,
  ...(lastSearchedAt === undefined
    ? {}
    : { lastSearchedAt: lastSearchedAt === null ? null : new Date(lastSearchedAt) }),
  ...(updatedAt === undefined ? {} : { updatedAt: new Date(updatedAt) }),
});

/**
 * What each request is waiting for — a film, or each of a series' episodes — kept in the service's
 * own schema. Several at once are written together, in one commit however many there are, as a
 * series can have a thousand episodes and each commit waits for the database's disk; those given the
 * very same changes are changed in one statement. What is to be changed or removed is held in one
 * order first, so two lots of changes to the same episodes take turns.
 *
 * @param db - The database.
 * @returns The store.
 */
const createDatabaseRequestItemStore = (db: RequestsDatabase): RequestItemStore => ({
  list: async () => (await db.select().from(requestItem)).map(asRecord),

  listOf: async (requestId) =>
    (await db.select().from(requestItem).where(eq(requestItem.requestId, requestId))).map(asRecord),

  find: async (id) => {
    const [row] = await db.select().from(requestItem).where(eq(requestItem.id, id));

    return row === undefined ? null : asRecord(row);
  },

  insert: async (record) => {
    await db.insert(requestItem).values(asRow(record));
    const [row] = await db.select().from(requestItem).where(eq(requestItem.id, record.id));

    return row === undefined ? record : asRecord(row);
  },

  update: async (id, changes) => {
    await db.update(requestItem).set(asRowChanges(changes)).where(eq(requestItem.id, id));
    const [row] = await db.select().from(requestItem).where(eq(requestItem.id, id));

    return row === undefined ? null : asRecord(row);
  },

  remove: async (id) =>
    countAffected(await db.delete(requestItem).where(eq(requestItem.id, id))) > 0,

  insertAll: async (records) => {
    if (records.length === 0) {
      return;
    }

    await db.transaction(async (within) => {
      for (let from = 0; from < records.length; from += ROWS_AT_ONCE) {
        await within
          .insert(requestItem)
          .values(records.slice(from, from + ROWS_AT_ONCE).map(asRow));
      }
    });
  },

  updateAll: async (updates) => {
    if (updates.length === 0) {
      return;
    }

    const idsByChanges = new Map<(typeof updates)[number]["changes"], string[]>();

    for (const { id, changes } of updates) {
      const alike = idsByChanges.get(changes);

      if (alike === undefined) {
        idsByChanges.set(changes, [id]);
      } else {
        alike.push(id);
      }
    }

    await db.transaction(async (within) => {
      await within
        .select({ id: requestItem.id })
        .from(requestItem)
        .where(
          inArray(
            requestItem.id,
            updates.map(({ id }) => id),
          ),
        )
        .orderBy(requestItem.id)
        .for("update");

      for (const [changes, ids] of idsByChanges) {
        await within
          .update(requestItem)
          .set(asRowChanges(changes))
          .where(inArray(requestItem.id, ids));
      }
    });
  },

  removeAll: async (ids) => {
    if (ids.length === 0) {
      return;
    }

    await db.transaction(async (within) => {
      await within
        .select({ id: requestItem.id })
        .from(requestItem)
        .where(inArray(requestItem.id, [...ids]))
        .orderBy(requestItem.id)
        .for("update");
      await within.delete(requestItem).where(inArray(requestItem.id, [...ids]));
    });
  },
});

export { createDatabaseRequestItemStore };
