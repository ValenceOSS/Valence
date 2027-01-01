import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { playlist, playlistFolder } from "@ValenceServer/db/Schema";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { createDatabasePlaylistFolders } from "@ValenceServer/playlists/folders/createDatabasePlaylistFolders";

const STARTING_POSTGRES_MS = 60_000;

/**
 * A household with two playlists to file, and the folders to file them in.
 *
 * @returns The folders and the playlists.
 */
const aShelf = async () => {
  const { db } = await aHousehold();
  const gym = randomUUID();
  const roadTrip = randomUUID();

  await db.insert(playlist).values([
    { id: gym, profileId: "pat", name: "Gym" },
    { id: roadTrip, profileId: "pat", name: "Road trip" },
  ]);

  const folders = createDatabasePlaylistFolders(db);

  /**
   * Makes a folder, for the tests that only want the folder made.
   *
   * @param profileId - Whose folder it is.
   * @param name - What it is called.
   * @param parentId - The folder it sits in.
   * @returns The folder, or nothing where it was not made.
   */
  const make = async (profileId: string, name: string, parentId: string | null) => {
    const made = await folders.create(profileId, name, parentId);

    return made.kind === "changed" ? made.folder : null;
  };

  return { db, folders, make, gym, roadTrip };
};

describe("createDatabasePlaylistFolders", { timeout: STARTING_POSTGRES_MS }, () => {
  it("keeps folders within folders, and files a playlist in one", async () => {
    const { folders, make, gym } = await aShelf();
    const moving = await make("pat", "Moving", null);
    const runs = await make("pat", "Runs", moving?.id ?? null);

    expect(await folders.file("pat", gym, runs?.id ?? null)).toBe(true);
    const read = await folders.read("pat");

    expect(read.folders.toSorted((left, right) => left.name.localeCompare(right.name))).toEqual([
      { id: moving?.id, parentId: null, name: "Moving" },
      { id: runs?.id, parentId: moving?.id, name: "Runs" },
    ]);
    expect(read.filed).toEqual([{ playlistId: gym, folderId: runs?.id }]);
  });

  it("refuses a folder of somebody else’s, and a folder inside itself", async () => {
    const { folders, make, gym } = await aShelf();
    const outer = await make("pat", "Outer", null);
    const inner = await make("pat", "Inner", outer?.id ?? null);

    expect(await folders.create("sam", "Theirs", outer?.id ?? null)).toEqual({ kind: "missing" });
    expect(await folders.file("sam", gym, outer?.id ?? null)).toBe(false);
    expect(await folders.change("pat", outer?.id ?? "", { parentId: inner?.id ?? null })).toEqual({
      kind: "loop",
    });
    expect(await folders.change("pat", inner?.id ?? "", { name: "Renamed" })).toMatchObject({
      kind: "changed",
      folder: { name: "Renamed", parentId: outer?.id },
    });
  });

  it("goes no more than eight folders deep, made there or moved there", async () => {
    const { folders, make } = await aShelf();
    let deepest: string | null = null;

    for (let depth = 1; depth <= 8; depth += 1) {
      deepest = (await make("pat", `Level ${depth.toString()}`, deepest))?.id ?? null;
    }

    expect(await folders.create("pat", "Too deep", deepest)).toEqual({ kind: "tooDeep" });

    const pair = await make("pat", "Pair", null);

    await make("pat", "Inside the pair", pair?.id ?? null);

    expect(await folders.change("pat", pair?.id ?? "", { parentId: deepest })).toEqual({
      kind: "tooDeep",
    });
  });

  it("answers rather than walking for ever where folders already sit inside each other, and lets one out", async () => {
    const { db, folders, make } = await aShelf();
    const one = await make("pat", "One", null);
    const two = await make("pat", "Two", one?.id ?? null);
    const outside = await make("pat", "Outside", null);

    await db
      .update(playlistFolder)
      .set({ parentId: two?.id ?? null })
      .where(eq(playlistFolder.id, one?.id ?? ""));

    expect(
      await folders.change("pat", outside?.id ?? "", { parentId: two?.id ?? null }),
    ).toMatchObject({ kind: "changed" });
    expect(await folders.change("pat", one?.id ?? "", { name: "Renamed" })).toEqual({
      kind: "loop",
    });
    expect(await folders.change("pat", one?.id ?? "", { parentId: null })).toMatchObject({
      kind: "changed",
    });
  });

  it("moves what a removed folder held up to where it sat, and back to the top from there", async () => {
    const { folders, make, gym, roadTrip } = await aShelf();
    const outer = await make("pat", "Outer", null);
    const inner = await make("pat", "Inner", outer?.id ?? null);

    await folders.file("pat", gym, inner?.id ?? null);
    await folders.file("pat", roadTrip, outer?.id ?? null);

    expect(await folders.remove("pat", inner?.id ?? "")).toBe(true);
    expect(
      (await folders.read("pat")).filed.map((filing) => filing.folderId).filter(Boolean),
    ).toEqual([outer?.id, outer?.id]);

    expect(await folders.remove("pat", outer?.id ?? "")).toBe(true);
    expect(await folders.read("pat")).toEqual({ folders: [], filed: [] });
  });

  it("takes a playlist back out to the top", async () => {
    const { folders, make, gym } = await aShelf();
    const folder = await make("pat", "Moving", null);

    await folders.file("pat", gym, folder?.id ?? null);
    await folders.file("pat", gym, null);

    expect((await folders.read("pat")).filed).toEqual([]);
  });
});
