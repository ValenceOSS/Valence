import { z } from "zod";
import { QueuedDownloadStateSchema } from "@ValenceContracts/schemas/DownloadQueue";
import {
  CatalogueAlbumSchema,
  MediaRequestKindSchema,
  MediaRequestStateSchema,
  RequesterSchema,
} from "@ValenceContracts/schemas/MediaRequest";

const CATALOGUE_STANDINGS = ["library", "linked", "requested", "askable"] as const;

const CatalogueStandingSchema = z.object({
  status: z.enum(CATALOGUE_STANDINGS),
  mediaId: z.string().nullable(),
  requestId: z.string().uuid().nullable(),
  requestState: MediaRequestStateSchema.nullable(),
  isGone: z.boolean().optional(),
  fromServer: z.string().nullable().optional(),
  askedBy: z.array(RequesterSchema).optional(),
});

const CatalogueTitleSchema = z.object({
  kind: MediaRequestKindSchema,
  id: z.string().min(1),
  title: z.string(),
  subtitle: z.string().nullable(),
  year: z.number().int().nullable(),
  overview: z.string().nullable(),
  posterUrl: z.string().nullable(),
  standing: CatalogueStandingSchema,
});

const CATALOGUE_LISTS = ["trending", "popular", "upcoming"] as const;

const CatalogueListSchema = z.enum(CATALOGUE_LISTS);

const CATALOGUE_BROWSE_KINDS = ["film", "series"] as const;

const CatalogueBrowseKindSchema = z.enum(CATALOGUE_BROWSE_KINDS);

const CatalogueBrowseSchema = z.object({
  kind: CatalogueBrowseKindSchema,
  list: CatalogueListSchema,
  studio: z.string().nullable(),
});

const CatalogueShelfSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  titles: z.array(CatalogueTitleSchema),
  browse: CatalogueBrowseSchema.nullable(),
});

const CatalogueStudioSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  logoUrl: z.string().nullable(),
  lightLogoUrl: z.string().nullable(),
});

const CatalogueGenreSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
});

const CatalogueDiscoverySchema = z.object({
  shelves: z.array(CatalogueShelfSchema),
  studios: z.array(CatalogueStudioSchema),
});

const SimilarTitlesSchema = z.object({
  titles: z.array(CatalogueTitleSchema),
});

const PersonCreditSchema = CatalogueTitleSchema.extend({
  role: z.string().nullable(),
  episodeCount: z.number().int().nonnegative().nullable(),
});

const PersonWorkSchema = z.object({
  titles: z.array(CatalogueTitleSchema),
  timeline: z.array(PersonCreditSchema),
});

const CataloguePageSchema = z.object({
  titles: z.array(CatalogueTitleSchema),
  page: z.number().int().positive(),
  hasMore: z.boolean(),
});

const CatalogueCreditSchema = z.object({
  personId: z.number().int().positive().nullable().default(null),
  name: z.string(),
  role: z.string().nullable(),
  photoUrl: z.string().nullable(),
});

const CatalogueReleaseSchema = CatalogueAlbumSchema.extend({
  coverUrl: z.string().nullable().default(null),
});

const CatalogueTrackSchema = z.object({
  disc: z.number().int().positive(),
  number: z.number().int().nonnegative(),
  title: z.string(),
  seconds: z.number().nonnegative().nullable(),
  previewUrl: z.string().nullable().optional(),
});

const AlbumFactsSchema = z.object({
  releasedOn: z.string().nullable(),
  type: z.string().nullable(),
  label: z.string().nullable(),
  catalogueNumber: z.string().nullable(),
  formats: z.array(z.string()),
  editions: z.number().int().nonnegative(),
  genres: z.array(z.string()),
});

const EPISODE_ON_THE_WAY_STATES = ["awaitingApproval", "requested", "downloading"] as const;

const EpisodeOnTheWaySchema = z.object({
  season: z.number().int().nonnegative(),
  episode: z.number().int().nonnegative(),
  state: z.enum(EPISODE_ON_THE_WAY_STATES),
});

const CatalogueTitleDetailSchema = CatalogueTitleSchema.extend({
  musicBrainzId: z.string().uuid().nullable(),
  backdropUrl: z.string().nullable(),
  logoUrl: z.string().nullable().default(null),
  genres: z.array(z.string()),
  runtimeMinutes: z.number().int().positive().nullable(),
  cast: z.array(CatalogueCreditSchema),
  albums: z.array(CatalogueReleaseSchema),
  authors: z.array(z.string()).default([]),
  narrators: z.array(z.string()).optional(),
  tracks: z.array(CatalogueTrackSchema).default([]),
  label: z.string().nullable().default(null),
  albumFacts: AlbumFactsSchema.nullable().default(null),
  trailerKey: z.string().nullable(),
  rating: z.number().nullish(),
  certification: z.string().nullish(),
  certificationRegion: z.string().nullish(),
  series: z
    .object({ asin: z.string().min(1), name: z.string().min(1), position: z.string().nullable() })
    .nullish(),
  episodesOnTheWay: z.array(EpisodeOnTheWaySchema).default([]),
  isStillReading: z.boolean().default(false),
});

const CATALOGUE_SEARCH_KINDS = ["film", "series", "artist", "album", "book"] as const;

const RequestProgressSchema = z.object({
  downloadId: z.string().uuid(),
  state: QueuedDownloadStateSchema,
  progress: z.number().min(0).max(1),
  sizeBytes: z.number().nonnegative().nullable(),
  doneBytes: z.number().nonnegative().nullable(),
  downloadBytesPerSecond: z.number().nonnegative().nullable(),
  secondsLeft: z.number().nonnegative().nullable(),
});

type CatalogueBrowse = z.infer<typeof CatalogueBrowseSchema>;
type CatalogueBrowseKind = z.infer<typeof CatalogueBrowseKindSchema>;
type CatalogueSearch = { kind: CatalogueBrowseKind; query: string };
type CatalogueDiscovery = z.infer<typeof CatalogueDiscoverySchema>;
type CatalogueFilters = {
  genre?: string;
  yearFrom?: number;
  yearTo?: number;
  minRating?: number;
};
type CatalogueGenre = z.infer<typeof CatalogueGenreSchema>;
type CatalogueList = z.infer<typeof CatalogueListSchema>;
type CataloguePage = z.infer<typeof CataloguePageSchema>;
type CatalogueStanding = z.infer<typeof CatalogueStandingSchema>;
type CatalogueStudio = z.infer<typeof CatalogueStudioSchema>;
type CatalogueTitle = z.infer<typeof CatalogueTitleSchema>;
type PersonWork = z.infer<typeof PersonWorkSchema>;
type SimilarTitles = z.infer<typeof SimilarTitlesSchema>;
type PersonCredit = z.infer<typeof PersonCreditSchema>;
type CatalogueRelease = z.infer<typeof CatalogueReleaseSchema>;
type CatalogueShelf = z.infer<typeof CatalogueShelfSchema>;
type CatalogueTitleDetail = z.infer<typeof CatalogueTitleDetailSchema>;
type AlbumFacts = z.infer<typeof AlbumFactsSchema>;
type CatalogueTrack = z.infer<typeof CatalogueTrackSchema>;

type EpisodeOnTheWay = z.infer<typeof EpisodeOnTheWaySchema>;
type RequestProgress = z.infer<typeof RequestProgressSchema>;

export type {
  AlbumFacts,
  CatalogueBrowse,
  CatalogueBrowseKind,
  CatalogueFilters,
  CatalogueGenre,
  CatalogueDiscovery,
  CatalogueList,
  CataloguePage,
  PersonWork,
  SimilarTitles,
  PersonCredit,
  CatalogueRelease,
  CatalogueSearch,
  CatalogueShelf,
  CatalogueStanding,
  CatalogueStudio,
  CatalogueTitle,
  CatalogueTitleDetail,
  CatalogueTrack,
  EpisodeOnTheWay,
  RequestProgress,
};

export {
  AlbumFactsSchema,
  CATALOGUE_BROWSE_KINDS,
  CATALOGUE_LISTS,
  CATALOGUE_SEARCH_KINDS,
  CATALOGUE_STANDINGS,
  CatalogueBrowseKindSchema,
  CatalogueBrowseSchema,
  CatalogueCreditSchema,
  CatalogueDiscoverySchema,
  CatalogueGenreSchema,
  CatalogueListSchema,
  CataloguePageSchema,
  PersonWorkSchema,
  SimilarTitlesSchema,
  CatalogueReleaseSchema,
  CatalogueShelfSchema,
  CatalogueStandingSchema,
  CatalogueStudioSchema,
  CatalogueTitleDetailSchema,
  CatalogueTitleSchema,
  CatalogueTrackSchema,
  EPISODE_ON_THE_WAY_STATES,
  EpisodeOnTheWaySchema,
  RequestProgressSchema,
};
