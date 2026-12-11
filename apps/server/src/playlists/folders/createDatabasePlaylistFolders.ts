import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { upsert } from '@ValenceDatabase/upsert';
import { playlistFiling, playlistFolder } from '#dialect/Schema';
import type { AnyValenceDatabase } from '#dialect/AnyValenceDatabase';
import type { PlaylistFolder } from '@ValenceContracts/schemas/PlaylistFolder';
import type { PlaylistFolderStore } from './PlaylistFolderStore';

/**
 * The folders each profile keeps its playlists in, and which folder each playlist is filed in —
 * the profile's own arrangement, so a folder can hold a playlist somebody else made and shares, or
 * one followed from outside, without touching that playlist for anybody else.
 *
 * A folder can sit inside another, but never inside itself or anything within it. Removing a folder
 * keeps everything it held: its folders and playlists move up to wherever it sat.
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

  const owned = async (profileId: string, folderId: string): Promise<PlaylistFolder | null> =>
    (await foldersOf(profileId)).find((folder) => folder.id === folderId) ?? null;

  return {
    read: async (profileId) => ({
      folders: await foldersOf(profileId),
      filed: await db
        .select({ playlistId: playlistFiling.playlistId, folderId: playlistFiling.folderId })
        .from(playlistFiling)
        .where(eq(playlistFiling.profileId, profileId)),
    }),

    create: async (profileId, name, parentId) => {
      if (parentId !== null && (await owned(profileId, parentId)) === null) {
        return null;
      }

      const folder = { id: randomUUID(), parentId, name };

      await db.insert(playlistFolder).values({ ...folder, profileId });

      return folder;
    },

    change: async (profileId, folderId, change) => {
      const every = await foldersOf(profileId);
      const folder = every.find((one) => one.id === folderId);

      if (folder === undefined) {
        return { kind: 'missing' };
      }

      const parentId = change.parentId === undefined ? folder.parentId : change.parentId;
      const byId = new Map(every.map((one) => [one.id, one]));

      if (parentId !== null && !byId.has(parentId)) {
        return { kind: 'missing' };
      }

      for (let above = parentId; above !== null; above = byId.get(above)?.parentId ?? null) {
        if (above === folderId) {
          return { kind: 'loop' };
        }
      }

      const name = change.name ?? folder.name;

      await db
        .update(playlistFolder)
        .set({ name, parentId, updatedAt: new Date() })
        .where(and(eq(playlistFolder.id, folderId), eq(playlistFolder.profileId, profileId)));

      return { kind: 'changed', folder: { id: folderId, parentId, name } };
    },

    remove: async (profileId, folderId) => {
      const folder = await owned(profileId, folderId);

      if (folder === null) {
        return false;
      }

      await db.transaction(async (tx) => {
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
      });

      return true;
    },

    file: async (profileId, playlistId, folderId) => {
      if (folderId === null) {
        await db
          .delete(playlistFiling)
          .where(
            and(eq(playlistFiling.profileId, profileId), eq(playlistFiling.playlistId, playlistId)),
          );

        return true;
      }

      if ((await owned(profileId, folderId)) === null) {
        return false;
      }

      await upsert(db, playlistFiling, {
        values: [{ profileId, playlistId, folderId }],
        target: [playlistFiling.profileId, playlistFiling.playlistId],
        set: { folderId },
      });

      return true;
    },
  };
};

export { createDatabasePlaylistFolders };
