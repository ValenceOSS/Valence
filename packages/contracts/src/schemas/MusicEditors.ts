import { z } from 'zod';

const EditorsPlaylistSchema = z.object({
  id: z.string(),
  url: z.string().url(),
  title: z.string(),
  curator: z.string().nullable(),
  coverUrl: z.string().nullable(),
  source: z.enum(['apple', 'deezer']),
  leadArtist: z.string().nullable().default(null),
  chart: z
    .object({
      size: z.number().int().positive(),
      place: z.string(),
      country: z.string().length(2).nullable(),
      isCity: z.boolean().default(false),
    })
    .nullable()
    .default(null),
});

const EditorsShelfSchema = z.object({
  title: z.string().nullable(),
  playlists: z.array(EditorsPlaylistSchema),
});

const EditorsShelvesSchema = z.object({ shelves: z.array(EditorsShelfSchema) });

type EditorsPlaylist = z.infer<typeof EditorsPlaylistSchema>;

type EditorsShelf = z.infer<typeof EditorsShelfSchema>;

type EditorsShelves = z.infer<typeof EditorsShelvesSchema>;

export type { EditorsPlaylist, EditorsShelf, EditorsShelves };

export { EditorsPlaylistSchema, EditorsShelfSchema, EditorsShelvesSchema };
