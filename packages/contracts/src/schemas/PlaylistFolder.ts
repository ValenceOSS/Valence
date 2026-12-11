import { z } from 'zod';

const PlaylistFolderSchema = z.object({
  id: z.string().uuid(),
  parentId: z.string().uuid().nullable(),
  name: z.string().min(1).max(100),
});

const PlaylistFilingSchema = z.object({
  playlistId: z.string().uuid(),
  folderId: z.string().uuid(),
});

const PlaylistFoldersSchema = z.object({
  folders: z.array(PlaylistFolderSchema),
  filed: z.array(PlaylistFilingSchema),
});

const CreatePlaylistFolderSchema = z.object({
  name: z.string().trim().min(1).max(100),
  parentId: z.string().uuid().nullable().default(null),
});

const ChangePlaylistFolderSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    parentId: z.string().uuid().nullable().optional(),
  })
  .refine((change) => change.name !== undefined || change.parentId !== undefined);

const FilePlaylistSchema = z.object({
  folderId: z.string().uuid().nullable(),
});

type PlaylistFolder = z.infer<typeof PlaylistFolderSchema>;

type PlaylistFiling = z.infer<typeof PlaylistFilingSchema>;

type PlaylistFolders = z.infer<typeof PlaylistFoldersSchema>;

type CreatePlaylistFolder = z.input<typeof CreatePlaylistFolderSchema>;

type ChangePlaylistFolder = z.infer<typeof ChangePlaylistFolderSchema>;

export type {
  ChangePlaylistFolder,
  CreatePlaylistFolder,
  PlaylistFiling,
  PlaylistFolder,
  PlaylistFolders,
};

export {
  ChangePlaylistFolderSchema,
  CreatePlaylistFolderSchema,
  FilePlaylistSchema,
  PlaylistFilingSchema,
  PlaylistFolderSchema,
  PlaylistFoldersSchema,
};
