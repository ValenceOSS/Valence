import { aRequestItem } from "@ValenceRequests/testing/aRequestItem";
import { createDatabaseRequestItemStore } from "@ValenceRequests/mediaRequests/createDatabaseRequestItemStore";
import { describe, expect, it } from "vitest";
import { aMediaRequest } from "@ValenceRequests/testing/aMediaRequest";
import { aScratchDatabase } from "@ValenceRequests/db/aScratchDatabase";
import { createDatabaseMediaRequestStore } from "@ValenceRequests/mediaRequests/createDatabaseMediaRequestStore";

describe("createDatabaseMediaRequestStore", () => {
  it("keeps, finds, changes and removes requests", async () => {
    const store = createDatabaseMediaRequestStore(await aScratchDatabase());
    const dune = aMediaRequest({ aliases: ["Dune: Part One"], seasons: null, indexerIds: null });

    expect(await store.insert(dune)).toEqual(dune);
    expect(await store.find(dune.id)).toEqual(dune);
    expect(
      await store.update(dune.id, {
        approval: "refused",
        catalogueCheckedAt: "2026-09-20T00:00:00.000Z",
        createdAt: "2026-09-18T00:00:00.000Z",
        updatedAt: "2026-09-20T00:00:00.000Z",
      }),
    ).toMatchObject({ approval: "refused", catalogueCheckedAt: "2026-09-20T00:00:00.000Z" });
    expect(await store.update(dune.id, { title: "Dune" })).toMatchObject({ title: "Dune" });
    expect(await store.list()).toHaveLength(1);
    expect(await store.remove(dune.id)).toBe(true);
    expect(await store.remove(dune.id)).toBe(false);
    expect(await store.find(dune.id)).toBeNull();
    expect(await store.update(dune.id, { title: "x" })).toBeNull();
  });

  it("removes several at once with all they wait for, and nothing of any other", async () => {
    const db = await aScratchDatabase();
    const store = createDatabaseMediaRequestStore(db);
    const items = createDatabaseRequestItemStore(db);
    const other = "4e8f2a6c-7b1d-4c3e-9f5a-2d6b8c0e1f3a";
    const itsItem = "6d2c8b4a-0e1f-4a3b-8c5d-9e7f1a2b3c4d";

    await store.insert(aMediaRequest());
    await store.insert(aMediaRequest({ id: other, tmdbId: 424242 }));
    await items.insert(aRequestItem());
    await items.insert(aRequestItem({ id: itsItem, requestId: other }));

    await store.removeAll([]);

    expect(await store.list()).toHaveLength(2);

    await store.removeAll([aMediaRequest().id]);

    expect((await store.list()).map(({ id }) => id)).toEqual([other]);
    expect((await items.list()).map(({ id }) => id)).toEqual([itsItem]);
  });
});
