import { z } from "zod";
import { MUSIC_SONG_SORTS } from "@ValenceContracts/constants/MUSIC_SONG_SORTS";
import { MusicTrackSchema } from "@ValenceContracts/schemas/Music";

const MusicSongSortSchema = z.enum(MUSIC_SONG_SORTS);

const MusicSongsQuerySchema = z.object({
  sort: MusicSongSortSchema.default("title"),
  order: z.enum(["asc", "desc"]).default("asc"),
  q: z.string().trim().max(200).optional(),
  genre: z.string().max(200).optional(),
  liked: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
  quality: z.enum(["lossless", "lossy"]).optional(),
  offset: z.coerce.number().int().nonnegative().default(0),
  limit: z.coerce.number().int().positive().max(200).default(100),
});

const MusicSongPageSchema = z.object({
  tracks: z.array(MusicTrackSchema),
  total: z.number().int().nonnegative(),
  totalSeconds: z.number().nonnegative(),
});

type MusicSongSort = z.infer<typeof MusicSongSortSchema>;
type MusicSongsQuery = z.infer<typeof MusicSongsQuerySchema>;
type MusicSongPage = z.infer<typeof MusicSongPageSchema>;

export type { MusicSongPage, MusicSongSort, MusicSongsQuery };

export { MusicSongPageSchema, MusicSongSortSchema, MusicSongsQuerySchema };
