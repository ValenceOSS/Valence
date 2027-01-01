import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { library } from "@ValenceServer/db/Schema";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { hasMusicLibrary } from "@ValenceServer/music/hasMusicLibrary";

const STARTING_POSTGRES_MS = 60_000;

describe("hasMusicLibrary", { timeout: STARTING_POSTGRES_MS }, () => {
  it("is true where a library holds music", async () => {
    const { db } = await aHousehold();

    expect(await hasMusicLibrary(db)).toBe(true);
  });

  it("is false where the libraries hold only films and shows", async () => {
    const { db } = await aHousehold();

    await db.delete(library).where(eq(library.kind, "music"));

    expect(await hasMusicLibrary(db)).toBe(false);
  });
});
