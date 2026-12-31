import { ArtistSeparatorsSchema } from "@ValenceContracts/schemas/ArtistSeparators";
import { AdvisorySchema } from "@ValenceContracts/schemas/Advisory";
import { z } from "zod";
import { CoverShapeSchema } from "@ValenceContracts/schemas/CoverShape";
import { ArtworkAddressesSchema } from "@ValenceContracts/schemas/ArtworkAddresses";
import { MediaItemSchema } from "@ValenceContracts/schemas/MediaItem";
import { FulfilmentSchema } from "@ValenceContracts/schemas/ArrApp";
import { HigherProfileAsksSchema } from "@ValenceContracts/schemas/HigherProfileAsks";
import { t } from "@ValenceI18n/t";
const LIBRARY_KINDS = ["movies", "shows", "anime", "music", "books", "audiobooks"] as const;

const EXTRA_KINDS = [
  "trailer",
  "behindTheScenes",
  "deletedScene",
  "featurette",
  "interview",
  "scene",
  "clip",
  "short",
  "sample",
  "other",
] as const;

const ExtraKindSchema = z.enum(EXTRA_KINDS);

const EXTRA_KIND_LABELS: Record<z.infer<typeof ExtraKindSchema>, string> = {
  trailer: t("common.trailer"),
  behindTheScenes: t("contracts.schemas.library.behindTheScenes"),
  deletedScene: t("contracts.schemas.library.deletedScene"),
  featurette: t("contracts.schemas.library.featurette"),
  interview: t("contracts.schemas.library.interview"),
  scene: t("contracts.schemas.library.scene"),
  clip: t("contracts.schemas.library.clip"),
  short: t("contracts.schemas.library.short"),
  sample: t("contracts.schemas.library.sample"),
  other: t("contracts.schemas.library.extra"),
};

const SELECTABLE_LIBRARY_KINDS = [
  "movies",
  "shows",
  "anime",
  "music",
  "books",
  "audiobooks",
] as const;

const LibraryKindSchema = z.enum(LIBRARY_KINDS);

const ScanResultSchema = z.object({
  added: z.number().int().nonnegative(),
  updated: z.number().int().nonnegative(),
  removed: z.number().int().nonnegative(),
  failed: z.number().int().nonnegative(),
  missing: z.number().int().nonnegative().optional(),
  returned: z.number().int().nonnegative().optional(),
});

const LibrarySchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  kind: LibraryKindSchema,
  flavour: z.string().max(40).nullable().optional(),
  path: z.string().min(1),
  itemCount: z.number().int().nonnegative(),
  sizeBytes: z
    .number()
    .nonnegative()
    .optional()
    .describe("How much the files of its films, episodes and songs take up on the disk."),
  lastScannedAt: z.string().datetime().nullable(),
  lastScan: ScanResultSchema.optional(),
  defaultAudioLanguage: z.string().nullable(),
  filesAtOnce: z.number().int().positive().max(16).nullable(),
  takesRequests: z.boolean().default(true),
  requestProfileId: z.string().uuid().nullable().default(null),
  requestPath: z.string().nullable().default(null),
  keepsShowsTogether: z.boolean().default(true),
  metadataLanguage: z.string().nullable().optional(),
  usesOriginalTitle: z.boolean().optional(),
  writesNfo: z.boolean().optional(),
  looksUpArtwork: z.boolean().optional(),
  splitsArtistsOn: ArtistSeparatorsSchema.optional(),
  measuresLoudness: z.boolean().optional(),
  coverShape: CoverShapeSchema.default("square"),
  higherProfileAsks: HigherProfileAsksSchema.default("ask"),
  fulfilment: FulfilmentSchema.nullable().optional(),
  linkedServerId: z.string().uuid().nullable().optional(),
  hasLock: z.boolean().optional(),
  isLocked: z.boolean().optional(),
});

const UpdateLibraryRequestSchema = z.object({
  kind: LibraryKindSchema.optional(),
  flavour: z.string().trim().min(1).max(40).nullable().optional(),
  defaultAudioLanguage: z.string().nullable(),
  filesAtOnce: z.number().int().positive().max(16).nullable().optional(),
  takesRequests: z.boolean().optional(),
  requestProfileId: z.string().uuid().nullable().optional(),
  requestPath: z.string().trim().nullable().optional(),
  keepsShowsTogether: z.boolean().optional(),
  metadataLanguage: z
    .string()
    .regex(/^[a-z]{2}(?:-[A-Z]{2})?$/u)
    .nullable()
    .optional(),
  usesOriginalTitle: z.boolean().optional(),
  writesNfo: z.boolean().optional(),
  looksUpArtwork: z.boolean().optional(),
  splitsArtistsOn: ArtistSeparatorsSchema.optional(),
  measuresLoudness: z.boolean().optional(),
  coverShape: CoverShapeSchema.optional(),
  higherProfileAsks: HigherProfileAsksSchema.optional(),
  fulfilment: FulfilmentSchema.nullable().optional(),
});

const MediaSummarySchema = z.object({
  id: z.string().uuid(),
  libraryId: z.string().uuid(),
  title: z.string().min(1),
  sortTitle: z.string().nullish(),
  year: z.number().int().min(1870).max(2200).nullable(),
  durationSeconds: z.number().positive(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  videoCodec: z.string(),
  videoRange: z.string(),
  audio: z.object({ codec: z.string(), channels: z.number(), isAtmos: z.boolean() }).nullish(),
  addedAt: z.string().datetime(),
  hasPoster: z.boolean().default(false),
  hasBackdrop: z.boolean().default(false),
  hasLogo: z.boolean().default(false),
  posterUrl: z.string().url().nullish(),
  artwork: ArtworkAddressesSchema.optional(),
  artworkRevision: z.number().int().nonnegative().optional(),
  seriesId: z.string().nullable().default(null),
  parentId: z.string().nullish(),
  extraKind: ExtraKindSchema.nullish(),
  versionLabel: z.string().nullish(),
  rating: z.number().nullish(),
  seriesTitle: z.string().nullish(),
  seriesSortTitle: z.string().nullish(),
  seasonNumber: z.number().int().nullish(),
  episodeNumber: z.number().int().nullish(),
  episodeNumberEnd: z.number().int().nullish(),
  genres: z.array(z.string()).nullish(),
  externalId: z.string().nullish(),
  sizeBytes: z.number().nonnegative().nullish(),
  releaseDate: z.string().nullish(),
  overview: z.string().nullish(),
  tagline: z.string().nullish(),
  certification: z.string().nullish(),
});

const CastMemberSchema = z.object({
  personId: z.number().int().positive().nullable().default(null),
  name: z.string(),
  role: z.string(),
  imageUrl: z.string().nullable(),
});

const MediaMetadataSchema = z.object({
  overview: z.string().nullish(),
  tagline: z.string().nullish(),
  certification: z.string().nullish(),
  certificationRegion: z.string().nullish(),
  advisories: z.array(AdvisorySchema).nullish(),
  genres: z.array(z.string()).nullish(),
  cast: z.array(CastMemberSchema).nullish(),
  rating: z.number().nullish(),
  hasPoster: z.boolean(),
  hasBackdrop: z.boolean(),
  hasLogo: z.boolean(),
  posterUrl: z.string().url().nullish(),
  seriesTitle: z.string().nullish(),
  seasonNumber: z.number().int().nullish(),
  episodeNumber: z.number().int().nullish(),
  episodeNumberEnd: z.number().int().nullish(),
  externalId: z.string().nullish(),
  releaseDate: z.string().nullish(),
  budget: z.number().nonnegative().nullish(),
  revenue: z.number().nonnegative().nullish(),
  status: z.string().nullish(),
  rottenTomatoes: z.number().int().min(0).max(100).nullish(),
});

const PreviewMomentSchema = z.object({
  atSeconds: z.number().int().nonnegative(),
  durationSeconds: z.number().int().positive().nullable(),
});

const MediaDetailSchema = MediaItemSchema.extend({
  libraryId: z.string().uuid(),
  artworkRevision: z.number().int().nonnegative().optional(),
  addedAt: z.string().datetime(),
  metadata: MediaMetadataSchema,
  parentId: z.string().nullish(),
  extraKind: ExtraKindSchema.nullish(),
  versionLabel: z.string().nullish(),
  trailerKey: z.string().nullish(),
  extras: z.array(MediaSummarySchema).optional(),
  versions: z.array(MediaSummarySchema).optional(),
  previewMoment: PreviewMomentSchema.nullish(),
});

const MediaPageSchema = z.object({
  items: z.array(MediaSummarySchema),
  total: z.number().int().nonnegative(),
});

const LibraryFacetsSchema = z.object({
  genres: z.array(z.string()),
  decades: z.array(z.number().int()),
  maxRating: z.number().nonnegative(),
  audioLanguages: z.array(z.string()).default([]),
  audioCodecs: z.array(z.string()).default([]),
  audioChannels: z.array(z.number().int().positive()).default([]),
  occasions: z.array(z.string()).default([]),
});

export type CastMember = z.infer<typeof CastMemberSchema>;
export type LibraryFacets = z.infer<typeof LibraryFacetsSchema>;
export type LibraryKind = z.infer<typeof LibraryKindSchema>;
export type ExtraKind = z.infer<typeof ExtraKindSchema>;
export type Library = z.infer<typeof LibrarySchema>;
export type MediaSummary = z.infer<typeof MediaSummarySchema>;
export type MediaPage = z.infer<typeof MediaPageSchema>;
export type MediaDetail = z.infer<typeof MediaDetailSchema>;
export type ScanResult = z.infer<typeof ScanResultSchema>;
export type PreviewMoment = z.infer<typeof PreviewMomentSchema>;

export {
  LIBRARY_KINDS,
  SELECTABLE_LIBRARY_KINDS,
  EXTRA_KINDS,
  EXTRA_KIND_LABELS,
  ExtraKindSchema,
  LibraryKindSchema,
  LibrarySchema,
  UpdateLibraryRequestSchema,
  LibraryFacetsSchema,
  MediaSummarySchema,
  MediaPageSchema,
  MediaDetailSchema,
  PreviewMomentSchema,
  MediaMetadataSchema,
  CastMemberSchema,
  ScanResultSchema,
};
