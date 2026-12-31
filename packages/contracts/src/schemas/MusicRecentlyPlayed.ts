import { z } from "zod";
import { MusicAlbumSchema, MusicArtistSchema } from "@ValenceContracts/schemas/Music";
import { MusicMixSummarySchema } from "@ValenceContracts/schemas/MusicMix";
import { PlaylistSummarySchema } from "@ValenceContracts/schemas/Playlist";

const MusicRecentlyPlayedItemSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("album"), album: MusicAlbumSchema }),
  z.object({ kind: z.literal("artist"), artist: MusicArtistSchema }),
  z.object({ kind: z.literal("playlist"), playlist: PlaylistSummarySchema }),
  z.object({ kind: z.literal("liked") }),
  z.object({ kind: z.literal("mix"), mix: MusicMixSummarySchema }),
]);

const MusicRecentlyPlayedSchema = z.object({
  items: z.array(MusicRecentlyPlayedItemSchema),
});

type MusicRecentlyPlayedItem = z.infer<typeof MusicRecentlyPlayedItemSchema>;

type MusicRecentlyPlayed = z.infer<typeof MusicRecentlyPlayedSchema>;

export type { MusicRecentlyPlayed, MusicRecentlyPlayedItem };

export { MusicRecentlyPlayedItemSchema, MusicRecentlyPlayedSchema };
