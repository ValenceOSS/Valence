import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { upsert } from "@ValenceDatabase/upsert";
import { playlistFiling, playlistFolder } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { PlaylistFolder } from "@ValenceContracts/schemas/PlaylistFolder";
import type { PlaylistFolderStore } from "@ValenceServer/playlists/folders/PlaylistFolderStore";

const DEEPEST = 8;

/**
 * How deep a folder sits, the top being one, stopping where the folders it sits in come round again.
 *
 * @param byId - The profile's folders, by id.
 * @param folderId - The folder, or nothing for the top.
 * @returns How many folders deep it is.
 */
const depthOf = (byId: ReadonlyMap<string, PlaylistFolder>, folderId: string | null): number => {
  const seen = new Set<string>();

  for (let at: string | null = folderId; at !== null && !seen.has(at);) {
    seen.add(at);
    at = byId.get(at)?.parentId ?? null;
  }

  return seen.size;
};

/**
 * How many folders deep a folder and everything inside it reach, itself being one.
 *
 * @param every - The profile's folders.
 * @param folderId - The folder.
 * @param seen - The folders already counted, so folders that come round again end the count.
 * @returns How many levels it spans.
 */
const heightOf = (
  every: readonly PlaylistFolder[],
  folderId: string,
  seen: Set<string> = new Set(),
): number => {
  seen.add(folderId);

  return (
    1 +
    Math.max(
      0,
      ...every
        .filter((one) => one.parentId === folderId && !seen.has(one.id))
        .map((one) => heightOf(every, one.id, seen)),
    )
  );
};

/**
 * Whether a folder sits anywhere inside another, stopping where the folders it sits in come round
 * again rather than walking them for ever.
 *
 * @param byId - The profile's folders, by id.
 * @param folderId - The folder that may be inside.
 * @param outerId - The folder it may be inside.
 * @returns Whether it is.
 */
const isWithin = (
  byId: ReadonlyMap<string, PlaylistFolder>,
  folderId: string | null,
  outerId: string,
): boolean => {
  const seen = new Set<string>();

  for (let at: string | null = folderId; at !== null && !seen.has(at);) {
    if (at === outerId) {
      return true;
    }

    seen.add(at);
    at = byId.get(at)?.parentId ?? null;
  }

  return false;
};

/**
 * Reads a profile's folders and holds them until the change being made is done, so a second change
 * waits for the first rather than deciding from what the first is about to alter.
 *
 * @param tx - The change being made.
 * @param profileId - The profile.
 * @returns Its folders.
 */
const heldFoldersOf = (tx: AnyValenceDatabase, profileId: string): Promise<PlaylistFolder[]> =>
  tx
    .select({ id: playlistFolder.id, parentId: playlistFolder.parentId, name: playlistFolder.name })
    .from(playlistFolder)
    .where(eq(playlistFolder.profileId, profileId))
    .for("update");

/**
 * The folders each profile keeps its playlists in, and which folder each playlist is filed in, as
 * that profile alone arranges them; each change holds the profile's folders until it is done, so two
 * at once cannot put a folder inside itself, and folders go no more than eight deep.
 *
 * @param db - The database.
 * @returns The folders.
 */
const createDatabasePlaylistFolders = (db: AnyValenceDatabase): PlaylistFolderStore => {
  const foldersOf = async (profileId: string): Promise<PlaylistFolder[]> =>
    db
      .select({
        id: playlistFolder.id,
        parentId: playlistFolder.parentId,
        name: playlistFolder.name,
      })
      .from(playlistFolder)
      .where(eq(playlistFolder.profileId, profileId));

  return {
    read: async (profileId) => ({
      folders: await foldersOf(profileId),
      filed: await db
        .select({ playlistId: playlistFiling.playlistId, folderId: playlistFiling.folderId })
        .from(playlistFiling)
        .where(eq(playlistFiling.profileId, profileId)),
    }),

    create: (profileId, name, parentId) =>
      db.transaction(async (tx) => {
        const every = await heldFoldersOf(tx, profileId);
        const byId = new Map(every.map((one) => [one.id, one]));

        if (parentId !== null && !byId.has(parentId)) {
          return { kind: "missing" } as const;
        }

        if (depthOf(byId, parentId) >= DEEPEST) {
          return { kind: "tooDeep" } as const;
        }

        const folder = { id: randomUUID(), parentId, name };

        await tx.insert(playlistFolder).values({ ...folder, profileId });

        return { kind: "changed", folder } as const;
      }),

    change: (profileId, folderId, change) =>
      db.transaction(async (tx) => {
        const every = await heldFoldersOf(tx, profileId);
        const byId = new Map(every.map((one) => [one.id, one]));
        const folder = byId.get(folderId);

        if (folder === undefined) {
          return { kind: "missing" } as const;
        }

        const parentId = change.parentId === undefined ? folder.parentId : change.parentId;

        if (parentId !== null && !byId.has(parentId)) {
          return { kind: "missing" } as const;
        }

        if (isWithin(byId, parentId, folderId)) {
          return { kind: "loop" } as const;
        }

        if (
          parentId !== folder.parentId &&
          depthOf(byId, parentId) + heightOf(every, folderId) > DEEPEST
        ) {
          return { kind: "tooDeep" } as const;
        }

        const name = change.name ?? folder.name;

        await tx
          .update(playlistFolder)
          .set({ name, parentId, updatedAt: new Date() })
          .where(and(eq(playlistFolder.id, folderId), eq(playlistFolder.profileId, profileId)));

        return { kind: "changed", folder: { id: folderId, parentId, name } } as const;
      }),

    remove: (profileId, folderId) =>
      db.transaction(async (tx) => {
        const folder = (await heldFoldersOf(tx, profileId)).find((one) => one.id === folderId);

        if (folder === undefined) {
          return false;
        }

        await tx
          .update(playlistFolder)
          .set({ parentId: folder.parentId, updatedAt: new Date() })
          .where(
            and(eq(playlistFolder.parentId, folderId), eq(playlistFolder.profileId, profileId)),
          );

        if (folder.parentId === null) {
          await tx.delete(playlistFiling).where(eq(playlistFiling.folderId, folderId));
        } else {
          await tx
            .update(playlistFiling)
            .set({ folderId: folder.parentId })
            .where(eq(playlistFiling.folderId, folderId));
        }

        await tx
          .delete(playlistFolder)
          .where(and(eq(playlistFolder.id, folderId), eq(playlistFolder.profileId, profileId)));

        return true;
      }),

    file: async (profileId, playlistId, folderId) => {
      if (folderId === null) {
        await db
          .delete(playlistFiling)
          .where(
            and(eq(playlistFiling.profileId, profileId), eq(playlistFiling.playlistId, playlistId)),
          );

        return true;
      }

      return db.transaction(async (tx) => {
        if (!(await heldFoldersOf(tx, profileId)).some((one) => one.id === folderId)) {
          return false;
        }

        await upsert(tx, playlistFiling, {
          values: [{ profileId, playlistId, folderId }],
          target: [playlistFiling.profileId, playlistFiling.playlistId],
          set: { folderId },
        });

        return true;
      });
    },
  };
};

export { createDatabasePlaylistFolders };
