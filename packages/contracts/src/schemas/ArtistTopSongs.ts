import { z } from "zod";
import { MusicTrackSchema } from "@ValenceContracts/schemas/Music";

const ArtistTopSongSchema = z.object({
  title: z.string(),
  album: z.string().nullable(),
  seconds: z.number().nonnegative().nullable(),
  previewUrl: z.string().nullable(),
  coverUrl: z.string().nullable(),
  track: MusicTrackSchema.nullable(),
  isRequested: z.boolean().optional(),
});

const ArtistTopSongsSchema = z.object({ songs: z.array(ArtistTopSongSchema) });

type ArtistTopSong = z.infer<typeof ArtistTopSongSchema>;
type ArtistTopSongs = z.infer<typeof ArtistTopSongsSchema>;

export type { ArtistTopSong, ArtistTopSongs };

export { ArtistTopSongSchema, ArtistTopSongsSchema };
