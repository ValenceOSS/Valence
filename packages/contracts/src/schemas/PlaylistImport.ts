import { z } from "zod";
import { PlaylistImportSourceSchema } from "@ValenceContracts/schemas/PlaylistImportSource";

const ImportPlaylistSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  source: PlaylistImportSourceSchema,
  keepsSynced: z.boolean().optional(),
  isPreview: z.boolean().optional(),
});

const PlaylistImportResultSchema = z.object({
  playlistId: z.string(),
  name: z.string(),
  songs: z.number().int(),
  matched: z.number().int(),
  skipped: z.number().int(),
});

const ListenBrainzPlaylistsSchema = z.object({
  playlists: z.array(z.object({ id: z.string(), title: z.string(), isMadeForYou: z.boolean() })),
});

type ImportPlaylist = z.infer<typeof ImportPlaylistSchema>;

type PlaylistImportResult = z.infer<typeof PlaylistImportResultSchema>;

type ListenBrainzPlaylists = z.infer<typeof ListenBrainzPlaylistsSchema>;

export type { ImportPlaylist, ListenBrainzPlaylists, PlaylistImportResult };

export { ImportPlaylistSchema, ListenBrainzPlaylistsSchema, PlaylistImportResultSchema };
