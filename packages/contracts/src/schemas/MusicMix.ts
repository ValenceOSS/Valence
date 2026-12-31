import { z } from "zod";
import { MusicTrackSchema } from "@ValenceContracts/schemas/Music";

const MIX_KINDS = [
  "daily",
  "onRepeat",
  "rediscover",
  "station",
  "genre",
  "decade",
  "newToYou",
  "deepCuts",
  "newReleases",
  "radio",
  "genreDiscovery",
  "throwback",
  "mood",
  "blend",
  "bestOf",
  "unplayed",
] as const;

const MixKindSchema = z.enum(MIX_KINDS);

const MixFaceSchema = z.object({
  id: z.string(),
  name: z.string(),
  albumId: z.string().nullable(),
  pictureUrl: z.string().nullable().default(null),
});

const MusicMixSummarySchema = z.object({
  id: z.string().min(1),
  kind: MixKindSchema,
  title: z.string(),
  detail: z.string(),
  trackCount: z.number().int().nonnegative(),
  ownedCount: z.number().int().nonnegative().optional(),
  coverAlbumIds: z.array(z.string()),
  coverUrls: z.array(z.string()).default([]),
  faces: z.array(MixFaceSchema).default([]),
});

const MusicMixListSchema = z.object({ mixes: z.array(MusicMixSummarySchema) });

const MixSuggestedSongSchema = z.object({
  title: z.string(),
  artist: z.string(),
  album: z.string().nullable(),
  coverUrl: z.string().nullable(),
  previewUrl: z.string().nullable().optional(),
  seconds: z.number().nonnegative().nullable().optional(),
  before: z.number().int().nonnegative(),
  isRequested: z.boolean().optional(),
});

const MusicMixSchema = MusicMixSummarySchema.extend({
  tracks: z.array(MusicTrackSchema),
  suggested: z.array(MixSuggestedSongSchema).default([]),
});

type MixKind = z.infer<typeof MixKindSchema>;

type MusicMixSummary = z.infer<typeof MusicMixSummarySchema>;

type MusicMix = z.infer<typeof MusicMixSchema>;

export type { MixKind, MusicMix, MusicMixSummary };

export { MIX_KINDS, MixKindSchema, MusicMixListSchema, MusicMixSchema, MusicMixSummarySchema };
