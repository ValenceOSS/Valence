import { z } from "zod";
import { MessageSchema } from "@ValenceI18n/MessageSchema";
import { t } from "@ValenceI18n/t";
import { ProblemCodeFieldSchema } from "@ValenceContracts/schemas/ProblemCode";
import { isBookRequest } from "@ValenceContracts/functions/isBookRequest";
import { isMusicRequest } from "@ValenceContracts/functions/isMusicRequest";
import { ReleaseSchema } from "@ValenceContracts/schemas/Indexer";
import { FulfilmentSchema } from "@ValenceContracts/schemas/ArrApp";
import { HigherProfileAsksSchema } from "@ValenceContracts/schemas/HigherProfileAsks";
import { MusicQualitySchema } from "@ValenceContracts/schemas/ParsedRelease";
import { AnimeAudioPolicySchema } from "@ValenceContracts/schemas/AnimeAudioPolicy";
import {
  AnimeFactsSchema,
  AnimeNumberingSchema,
  AnimeQuestionSchema,
  CourOrderSchema,
} from "@ValenceContracts/schemas/Anime";
import { PlaylistMissingSongSchema } from "@ValenceContracts/schemas/Playlist";

const MEDIA_REQUEST_KINDS = [
  "film",
  "series",
  "artist",
  "album",
  "song",
  "book",
  "bookSeries",
] as const;

const MediaRequestKindSchema = z.enum(MEDIA_REQUEST_KINDS);

const MUSIC_REQUEST_KINDS = ["artist", "album", "song"] as const;

const MUSIC_CATALOGUE_KINDS = ["artist", "album"] as const;

const BOOK_REQUEST_KINDS = ["book"] as const;

const OpenLibraryIdSchema = z.number().int().positive();

const AudibleAsinSchema = z.string().regex(/^[A-Z0-9]{10}$/);

const RELEASE_TYPES = ["album", "mixtape", "ep", "single", "live", "compilation"] as const;

const DEFAULT_RELEASE_TYPES: readonly ReleaseType[] = ["album", "mixtape", "ep"];

const ReleaseTypeSchema = z.enum(RELEASE_TYPES);

const ReleaseTypesSchema = z.array(ReleaseTypeSchema).min(1).max(RELEASE_TYPES.length);

const MusicBrainzIdSchema = z.string().uuid();

const BOOK_FORMATS = ["ebook", "audiobook"] as const;

const BookFormatSchema = z.enum(BOOK_FORMATS);

const BookFormatsSchema = z
  .array(BookFormatSchema)
  .min(1)
  .max(BOOK_FORMATS.length)
  .refine((formats) => new Set(formats).size === formats.length);

const REQUEST_ITEM_STATES = [
  "waiting",
  "wanted",
  "searching",
  "chosen",
  "downloading",
  "filing",
  "filed",
  "available",
  "failed",
] as const;

const RequestItemStateSchema = z.enum(REQUEST_ITEM_STATES);

const MEDIA_REQUEST_STATES = ["awaitingApproval", "refused", ...REQUEST_ITEM_STATES] as const;

const MediaRequestStateSchema = z.enum(MEDIA_REQUEST_STATES);

const REQUEST_APPROVALS = ["awaiting", "approved", "refused"] as const;

const RequestApprovalSchema = z.enum(REQUEST_APPROVALS);

const REQUEST_ORIGINS = ["asked", "monitored"] as const;

const RequestOriginSchema = z.enum(REQUEST_ORIGINS);

const CalendarDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const ReleaseDatesSchema = z.object({
  theatrical: CalendarDateSchema.nullable(),
  digital: CalendarDateSchema.nullable(),
  physical: CalendarDateSchema.nullable(),
});

const NO_RELEASE_DATES = { theatrical: null, digital: null, physical: null } as const;

const CatalogueEpisodeSchema = z.object({
  season: z.number().int().nonnegative(),
  episode: z.number().int().nonnegative(),
  title: z.string(),
  airDate: CalendarDateSchema.nullable(),
});

const AlbumTrackSchema = z.object({
  title: z.string(),
  seconds: z.number().int().nonnegative().nullable(),
  recordingId: z.string().max(100).nullish(),
  place: z.number().int().positive().nullish(),
  disc: z.number().int().positive().nullish(),
});

const SongFactsSchema = z.object({
  recordingId: MusicBrainzIdSchema,
  albumMusicBrainzId: MusicBrainzIdSchema,
  album: z.string(),
  place: z.number().int().positive().nullable(),
  disc: z.number().int().positive().nullable().default(null),
});

const CatalogueAlbumSchema = z.object({
  id: MusicBrainzIdSchema,
  title: z.string(),
  type: ReleaseTypeSchema.nullable(),
  firstReleased: CalendarDateSchema.nullable(),
  trackCount: z.number().int().positive().nullish(),
  isOnAnAlbum: z.boolean().optional(),
  tracks: z.array(AlbumTrackSchema).optional(),
});

const NarrationSchema = z.object({
  asin: z.string().min(1).max(20),
  narrators: z.array(z.string().min(1)).max(20),
  runtimeMinutes: z.number().int().positive().nullable(),
  series: z.string().nullable().default(null),
  seriesAsin: AudibleAsinSchema.nullish(),
  seriesPosition: z.string().max(20).nullish(),
});

const SeriesBookSchema = z.object({
  asin: AudibleAsinSchema,
  title: z.string().min(1),
  position: z.string().max(20).nullable(),
  isCompanion: z.boolean(),
  author: z.string().nullable(),
  year: z.number().int().nullable(),
  openLibraryId: OpenLibraryIdSchema.nullable(),
  coverUrl: z.string().nullable().default(null),
  narrations: z.array(NarrationSchema).max(20).default([]),
});

const RequestCatalogueSchema = z.object({
  title: z.string().min(1),
  year: z.number().int().nullable(),
  aliases: z.array(z.string().min(1)).max(50).default([]),
  overview: z.string().nullable().default(null),
  posterUrl: z.string().nullable().default(null),
  runtimeMinutes: z.number().int().positive().nullable().default(null),
  releaseDates: ReleaseDatesSchema.default(NO_RELEASE_DATES),
  episodes: z.array(CatalogueEpisodeSchema).max(5000).default([]),
  seasonPosters: z
    .array(z.object({ season: z.number().int().nonnegative(), posterUrl: z.string() }))
    .max(500)
    .optional(),
  isEnded: z.boolean().default(false),
  artist: z.string().nullable().default(null),
  albums: z.array(CatalogueAlbumSchema).max(2000).default([]),
  narrations: z.array(NarrationSchema).max(20).optional(),
  isAnime: z.boolean().optional(),
  anime: AnimeFactsSchema.nullish(),
  books: z.array(SeriesBookSchema).max(200).optional(),
  song: SongFactsSchema.nullish(),
  tvdbId: z.number().int().positive().nullish(),
  imdbId: z
    .string()
    .regex(/^tt\d+$/)
    .nullish(),
});

const AskingProfileSchema = z.object({
  profileId: z.string().uuid(),
  name: z.string(),
});

const RequesterSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  profileId: z.string().uuid().nullable().optional(),
  profileName: z.string().nullable().optional(),
  faceProfileId: z.string().uuid().nullable().optional(),
  askingProfile: AskingProfileSchema.nullable().optional(),
});

const AskerNamesSchema = z.object({
  askers: z.array(RequesterSchema.pick({ id: true, name: true })),
  profiles: z.array(AskingProfileSchema).default([]),
});

const ProfileAskSchema = z.object({
  asker: RequesterSchema,
  profileId: z.string().uuid(),
  profileName: z.string().nullable().default(null),
});

const ProfileAskDecisionSchema = z.object({ choice: z.enum(["switch", "keep", "both"]) });

const HeldEpisodeSchema = z.object({
  season: z.number().int().nonnegative(),
  episode: z.number().int().nonnegative(),
});

const SeasonFolderSchema = z.object({
  season: z.number().int().nonnegative(),
  folder: z.string().min(1),
});

const HeldAlbumSchema = z.object({ id: MusicBrainzIdSchema, quality: MusicQualitySchema });

const HeldInLibrarySchema = z.object({
  mediaId: z.string().min(1).nullable().default(null),
  episodes: z.array(HeldEpisodeSchema).max(10_000).default([]),
  albums: z.array(HeldAlbumSchema).max(2000).optional(),
  folder: z.string().min(1).nullable().default(null),
  seasonFolders: z.array(SeasonFolderSchema).max(200).default([]),
});

const SeasonsSchema = z.array(z.number().int().nonnegative()).max(200).nullable();

/**
 * Says where a request lacks the id its kind is found by: a TMDB id for a film or a series, a
 * MusicBrainz id for an artist, an album or a song — or, for a song, its name — and an Open
 * Library id or an Audible id for a book.
 *
 * @param asked - The request.
 * @param context - Where to say so.
 */
const needsItsId = (
  asked: {
    kind: MediaRequestKind;
    tmdbId?: number | null | undefined;
    musicBrainzId?: string | null | undefined;
    openLibraryId?: number | null | undefined;
    asin?: string | null | undefined;
    seriesAsin?: string | null | undefined;
    named?: object | null | undefined;
  },
  context: z.RefinementCtx,
): void => {
  if (asked.kind === "song" && asked.named !== undefined && asked.named !== null) {
    return;
  }

  if (asked.kind === "bookSeries") {
    if (asked.seriesAsin === undefined || asked.seriesAsin === null) {
      context.addIssue({
        code: "custom",
        path: ["seriesAsin"],
        message: t("contracts.schemas.mediaRequest.aBookSeriesIsAskedForBy"),
      });
    }

    return;
  }

  const isBook = isBookRequest(asked.kind);
  const isMusic = isMusicRequest(asked.kind);
  const id = isBook
    ? (asked.openLibraryId ?? asked.asin)
    : isMusic
      ? asked.musicBrainzId
      : asked.tmdbId;

  if (id === undefined || id === null) {
    context.addIssue({
      code: "custom",
      path: [isBook ? "openLibraryId" : isMusic ? "musicBrainzId" : "tmdbId"],
      message: isBook
        ? t("contracts.schemas.mediaRequest.aBookIsAskedForBy")
        : isMusic
          ? t("contracts.schemas.mediaRequest.musicIsAskedForByIts")
          : t("contracts.schemas.mediaRequest.aFilmOrSeriesIsAsked"),
    });
  }
};

const MediaRequestAskSchema = z
  .object({
    kind: MediaRequestKindSchema,
    tmdbId: z.number().int().positive().optional(),
    musicBrainzId: MusicBrainzIdSchema.optional(),
    openLibraryId: OpenLibraryIdSchema.optional(),
    asin: AudibleAsinSchema.optional(),
    seriesAsin: AudibleAsinSchema.optional(),
    albumMusicBrainzId: MusicBrainzIdSchema.optional(),
    named: PlaylistMissingSongSchema.optional(),
    seasons: SeasonsSchema.default(null),
    followsNewSeasons: z.boolean().default(true),
    releaseTypes: ReleaseTypesSchema.optional(),
    bookFormats: BookFormatsSchema.optional(),
    companionsWanted: z.array(AudibleAsinSchema).max(100).optional(),
    keepsOneNarrator: z.boolean().optional(),
    libraryId: z.string().uuid().optional(),
    profileId: z.string().uuid().optional(),
    isPickedByHand: z.boolean().default(false),
    release: ReleaseSchema.optional(),
    origin: RequestOriginSchema.default("asked"),
  })
  .superRefine(needsItsId);

const MediaRequestDraftSchema = z
  .object({
    kind: MediaRequestKindSchema,
    tmdbId: z.number().int().positive().nullable().default(null),
    musicBrainzId: MusicBrainzIdSchema.nullable().default(null),
    openLibraryId: OpenLibraryIdSchema.nullable().default(null),
    asin: AudibleAsinSchema.nullable().default(null),
    seriesAsin: AudibleAsinSchema.nullable().default(null),
    companionsWanted: z.array(AudibleAsinSchema).max(100).default([]),
    keepsOneNarrator: z.boolean().default(false),
    seriesNarrators: z.array(z.string().min(1)).max(20).default([]),
    libraryId: z.string().min(1),
    libraryPath: z.string().min(1),
    libraryLanguage: z.string().min(2).max(8).nullable().default(null),
    profileId: z.string().uuid().nullable().default(null),
    isPickedByHand: z.boolean().default(false),
    seasons: SeasonsSchema.default(null),
    followsNewSeasons: z.boolean().default(true),
    releaseTypes: ReleaseTypesSchema.nullable().default(null),
    upgradesToLossless: z.boolean().default(false),
    bookFormats: BookFormatsSchema.default(["ebook"]),
    narrationsWanted: z.array(z.string().min(1).max(20)).max(20).nullable().optional(),
    requestedBy: RequesterSchema,
    higherProfileAsks: HigherProfileAsksSchema.default("ask"),
    isApproved: z.boolean(),
    catalogue: RequestCatalogueSchema,
    handOff: FulfilmentSchema.nullable().default(null),
    held: HeldInLibrarySchema.nullable().default(null),
    origin: RequestOriginSchema.default("asked"),
  })
  .superRefine(needsItsId);

const RequestItemSchema = z.object({
  id: z.string().uuid(),
  musicBrainzId: MusicBrainzIdSchema.nullable(),
  season: z.number().int().nonnegative().nullable(),
  episode: z.number().int().nonnegative().nullable(),
  format: BookFormatSchema.nullish(),
  versionProfileId: z.string().uuid().nullish(),
  title: z.string(),
  airDate: CalendarDateSchema.nullable(),
  state: RequestItemStateSchema,
  problem: MessageSchema.nullable(),
  problemCode: ProblemCodeFieldSchema,
  releaseTitle: z.string().nullable(),
  downloadId: z.string().uuid().nullable(),
  filePath: z.string().nullable(),
  score: z.number().nullable(),
  downloadedBytes: z.number().nonnegative().nullish(),
  downloadSeconds: z.number().nonnegative().nullish(),
  isFollowed: z.boolean().default(true),
  trackCount: z.number().int().positive().nullish(),
  filedTrackCount: z.number().int().nonnegative().nullish(),
  heldQuality: MusicQualitySchema.nullish(),
  narration: z.string().nullish(),
  cour: z.number().int().nonnegative().nullish(),
  absolute: z.number().int().positive().nullish(),
  filedMinutes: z.number().nonnegative().nullish(),
  isPickedByHand: z.boolean().optional(),
  lastSearchedAt: z.string().datetime().nullable(),
  updatedAt: z.string().datetime(),
});

const MediaRequestSchema = z.object({
  id: z.string().uuid(),
  kind: MediaRequestKindSchema,
  tmdbId: z.number().int().positive().nullable(),
  musicBrainzId: MusicBrainzIdSchema.nullable(),
  openLibraryId: OpenLibraryIdSchema.nullable(),
  asin: AudibleAsinSchema.nullish(),
  seriesAsin: AudibleAsinSchema.nullish(),
  seriesRequestId: z.string().uuid().nullish(),
  title: z.string(),
  artistName: z.string().nullable(),
  year: z.number().int().nullable(),
  overview: z.string().nullable(),
  posterUrl: z.string().nullable(),
  libraryId: z.string(),
  profileId: z.string().nullable(),
  profileName: z.string().nullish(),
  isPickedByHand: z.boolean(),
  state: MediaRequestStateSchema,
  problem: MessageSchema.nullable(),
  problemCode: ProblemCodeFieldSchema,
  approval: RequestApprovalSchema,
  refusedBecause: MessageSchema.nullable(),
  requestedBy: RequesterSchema,
  alsoAskedBy: z.array(RequesterSchema).default([]),
  origin: RequestOriginSchema.default("asked"),
  isFollowed: z.boolean().default(false),
  profileAsk: ProfileAskSchema.nullable().default(null),
  isHandedOff: z.boolean().optional(),
  seasons: SeasonsSchema,
  followsNewSeasons: z.boolean().default(false),
  releaseTypes: ReleaseTypesSchema.nullable(),
  upgradesToLossless: z.boolean().optional(),
  bookFormats: BookFormatsSchema.nullish(),
  narrations: z.array(NarrationSchema).nullish(),
  books: z.array(SeriesBookSchema).nullish(),
  song: SongFactsSchema.nullish(),
  companionsWanted: z.array(AudibleAsinSchema).nullish(),
  keepsOneNarrator: z.boolean().optional(),
  isAskingNarration: z.boolean().optional(),
  versions: z.array(z.string().uuid()).nullish(),
  anime: AnimeFactsSchema.nullish(),
  animeAudio: AnimeAudioPolicySchema.nullish(),
  preferredGroup: z.string().nullish(),
  courOrder: CourOrderSchema.nullish(),
  numberingByGroup: z.record(z.string(), AnimeNumberingSchema).nullish(),
  animeQuestions: z.array(AnimeQuestionSchema).max(50).nullish(),
  indexerIds: z.array(z.string().uuid()).max(100).nullish(),
  releaseDate: CalendarDateSchema.nullable(),
  releaseDates: ReleaseDatesSchema.default(NO_RELEASE_DATES),
  items: z.array(RequestItemSchema),
  mediaId: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

const MediaRequestChangeSchema = z.object({
  profileId: z.string().uuid().nullable().optional(),
  isPickedByHand: z.boolean().optional(),
  seasons: SeasonsSchema.optional(),
  followsNewSeasons: z.boolean().optional(),
  releaseTypes: ReleaseTypesSchema.optional(),
  upgradesToLossless: z.boolean().optional(),
  bookFormats: BookFormatsSchema.optional(),
  libraryId: z.string().min(1).optional(),
  libraryPath: z.string().min(1).optional(),
  animeAudio: AnimeAudioPolicySchema.nullable().optional(),
  preferredGroup: z.string().trim().min(1).max(80).nullable().optional(),
  courOrder: CourOrderSchema.optional(),
  companionsWanted: z.array(AudibleAsinSchema).max(100).optional(),
  keepsOneNarrator: z.boolean().optional(),
  indexerIds: z.array(z.string().uuid()).max(100).nullable().optional(),
});

const NarrationDecisionSchema = z.object({
  asins: z.array(z.string().min(1).max(20)).min(1).max(5),
});

const MEDIA_REQUEST_DECISIONS = ["approve", "refuse"] as const;

const MediaRequestDecisionSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(100),
  decision: z.enum(MEDIA_REQUEST_DECISIONS),
  reason: z.string().trim().max(500).default(""),
});

const MediaRequestDecidedSchema = z.object({
  decided: z.array(MediaRequestSchema),
  refused: z.array(z.object({ id: z.string().uuid(), problem: MessageSchema })),
});

const BlockedReleaseSchema = z.object({
  id: z.string().min(1),
  requestId: z.string().uuid(),
  title: z.string(),
  indexerId: z.string().nullable(),
  reason: MessageSchema,
  at: z.string().datetime(),
});

const MediaRequestRevisionSchema = z.object({
  change: MediaRequestChangeSchema,
  catalogue: RequestCatalogueSchema.nullable().default(null),
  held: HeldInLibrarySchema.nullable().default(null),
});

const MediaRequestAddedSchema = z.object({ request: MediaRequestSchema, isNew: z.boolean() });

const MediaRequestRefusalSchema = z.object({
  reason: z.string().trim().max(500).default(""),
});

const MediaRequestPickSchema = z.object({
  release: ReleaseSchema,
  keepsBoth: z.boolean().optional(),
});

const DOWNLOAD_STOP_NEXT = ["another", "byHand", "nothing"] as const;

const DownloadStopSchema = z.object({
  next: z.enum(DOWNLOAD_STOP_NEXT),
  isDeletingFiles: z.boolean().default(true),
});

const MediaRequestFollowSchema = z.object({
  itemIds: z.array(z.string().uuid()).min(1).max(10_000),
  isFollowed: z.boolean(),
});

const MediaRequestRemovalSchema = z.object({
  isDeletingFiles: z.boolean().default(false),
});

const RequestCatalogueUpdateSchema = z.object({
  catalogue: RequestCatalogueSchema,
  libraryPath: z.string().min(1).optional(),
  held: HeldInLibrarySchema.nullable().default(null),
});

const MediaRequestArrivalSchema = z.object({ mediaId: z.string().min(1) });

const MediaRequestDepartureSchema = z.object({ mediaId: z.string().min(1).nullable() });

const MediaRequestArrivalsSchema = z.object({
  mediaId: z.string().min(1),
  episodes: z.array(HeldEpisodeSchema).max(10_000).nullable().default(null),
  albums: z.array(MusicBrainzIdSchema).max(2000).nullable().default(null),
});

const MediaRequestArrivedSchema = z.object({
  request: MediaRequestSchema,
  newlyAvailable: z.number().int().nonnegative(),
  versionsArrived: z.array(z.string().uuid()).default([]),
});

const FollowedRequestSchema = z.object({
  id: z.string().uuid(),
  kind: MediaRequestKindSchema,
  tmdbId: z.number().int().positive().nullable(),
  musicBrainzId: MusicBrainzIdSchema.nullable(),
  openLibraryId: OpenLibraryIdSchema.nullable(),
  asin: AudibleAsinSchema.nullish(),
  seriesAsin: AudibleAsinSchema.nullish(),
  libraryId: z.string(),
  courOrder: CourOrderSchema.nullish(),
  song: SongFactsSchema.nullish(),
});

const SEASON_STANDINGS = ["askable", "requested", "partly", "library"] as const;

const SeasonStandingSchema = z.enum(SEASON_STANDINGS);

const CatalogueSeasonSchema = z.object({
  season: z.number().int().nonnegative(),
  name: z.string().nullish(),
  episodeCount: z.number().int().nonnegative(),
  firstAired: CalendarDateSchema.nullable(),
  standing: SeasonStandingSchema.default("askable"),
  posterUrl: z.string().nullish(),
  matchedTo: z.object({ title: z.string(), year: z.number().int().nullable() }).nullish(),
});

const MusicCatalogueHitSchema = z.object({
  kind: z.enum(MUSIC_CATALOGUE_KINDS),
  musicBrainzId: MusicBrainzIdSchema,
  title: z.string(),
  artist: z.string().nullable(),
  disambiguation: z.string().nullable(),
  type: ReleaseTypeSchema.nullable(),
  year: z.number().int().nullable(),
  coverUrl: z.string().nullable(),
});

const RequestLogEntrySchema = z.object({
  id: z.number().int().positive(),
  at: z.string().datetime(),
  message: MessageSchema,
  problemCode: ProblemCodeFieldSchema,
});

const SearchScopeSchema = z.object({
  season: z.number().int().nonnegative(),
  episode: z.number().int().nonnegative().nullable().default(null),
});

const MissingSearchSchema = z.object({
  searched: z.number().int().nonnegative(),
  startedAt: z.string().datetime(),
});

type MediaRequestKind = (typeof MEDIA_REQUEST_KINDS)[number];
type MusicRequestKind = (typeof MUSIC_REQUEST_KINDS)[number];
type MusicCatalogueKind = (typeof MUSIC_CATALOGUE_KINDS)[number];
type BookRequestKind = (typeof BOOK_REQUEST_KINDS)[number];
type VideoRequestKind = Exclude<
  MediaRequestKind,
  MusicRequestKind | BookRequestKind | "bookSeries"
>;
type ReleaseType = (typeof RELEASE_TYPES)[number];
type BookFormat = (typeof BOOK_FORMATS)[number];
type AlbumTrack = z.infer<typeof AlbumTrackSchema>;
type SongFacts = z.infer<typeof SongFactsSchema>;
type CatalogueAlbum = z.infer<typeof CatalogueAlbumSchema>;
type MusicCatalogueHit = z.infer<typeof MusicCatalogueHitSchema>;
type RequestItemState = (typeof REQUEST_ITEM_STATES)[number];
type MediaRequestState = (typeof MEDIA_REQUEST_STATES)[number];
type CatalogueEpisode = z.infer<typeof CatalogueEpisodeSchema>;
type ReleaseDates = z.infer<typeof ReleaseDatesSchema>;
type RequestCatalogue = z.infer<typeof RequestCatalogueSchema>;
type RequestCatalogueDraft = z.input<typeof RequestCatalogueSchema>;
type MediaRequestAsk = z.input<typeof MediaRequestAskSchema>;
type MediaRequestDraft = z.input<typeof MediaRequestDraftSchema>;
type RequestItem = z.infer<typeof RequestItemSchema>;
type MediaRequest = z.infer<typeof MediaRequestSchema>;
type MediaRequestChange = z.infer<typeof MediaRequestChangeSchema>;
type MediaRequestDecided = z.infer<typeof MediaRequestDecidedSchema>;
type BlockedRelease = z.infer<typeof BlockedReleaseSchema>;
type MediaRequestRevision = z.input<typeof MediaRequestRevisionSchema>;
type MediaRequestAdded = z.infer<typeof MediaRequestAddedSchema>;
type RequestCatalogueUpdate = z.input<typeof RequestCatalogueUpdateSchema>;
type FollowedRequest = z.infer<typeof FollowedRequestSchema>;
type HeldEpisode = z.infer<typeof HeldEpisodeSchema>;
type HeldAlbum = z.infer<typeof HeldAlbumSchema>;
type Narration = z.infer<typeof NarrationSchema>;
type SeriesBook = z.infer<typeof SeriesBookSchema>;
type NarrationDecision = z.infer<typeof NarrationDecisionSchema>;
type HeldInLibrary = z.infer<typeof HeldInLibrarySchema>;
type RequestOrigin = z.infer<typeof RequestOriginSchema>;
type SeasonFolder = z.infer<typeof SeasonFolderSchema>;
type MediaRequestArrivals = z.input<typeof MediaRequestArrivalsSchema>;
type MediaRequestArrived = z.infer<typeof MediaRequestArrivedSchema>;
type MediaRequestDeparture = z.infer<typeof MediaRequestDepartureSchema>;
type MissingSearch = z.infer<typeof MissingSearchSchema>;
type SearchScope = z.infer<typeof SearchScopeSchema>;
type DownloadStop = z.input<typeof DownloadStopSchema>;
type DownloadStopNext = (typeof DOWNLOAD_STOP_NEXT)[number];
type MediaRequestFollow = z.infer<typeof MediaRequestFollowSchema>;
type MediaRequestRemoval = z.input<typeof MediaRequestRemovalSchema>;
type RequestLogEntry = z.infer<typeof RequestLogEntrySchema>;
type CatalogueSeason = z.infer<typeof CatalogueSeasonSchema>;
type SeasonStanding = (typeof SEASON_STANDINGS)[number];

type Requester = z.infer<typeof RequesterSchema>;
type AskingProfile = z.infer<typeof AskingProfileSchema>;
type AskerNames = z.infer<typeof AskerNamesSchema>;
type ProfileAsk = z.infer<typeof ProfileAskSchema>;
type ProfileAskDecision = z.infer<typeof ProfileAskDecisionSchema>;

export type {
  AskingProfile,
  AskerNames,
  RequestOrigin,
  AlbumTrack,
  BookFormat,
  BlockedRelease,
  BookRequestKind,
  CatalogueAlbum,
  CatalogueEpisode,
  CatalogueSeason,
  DownloadStop,
  DownloadStopNext,
  MediaRequestFollow,
  MediaRequestRemoval,
  SeasonStanding,
  FollowedRequest,
  HeldAlbum,
  Narration,
  SeriesBook,
  NarrationDecision,
  HeldEpisode,
  HeldInLibrary,
  MediaRequest,
  MediaRequestArrivals,
  MediaRequestArrived,
  MediaRequestDeparture,
  MediaRequestAdded,
  MediaRequestAsk,
  MediaRequestChange,
  MediaRequestDecided,
  MediaRequestDraft,
  MediaRequestKind,
  MediaRequestRevision,
  MediaRequestState,
  MissingSearch,
  MusicCatalogueHit,
  MusicCatalogueKind,
  MusicRequestKind,
  SongFacts,
  ReleaseType,
  RequestCatalogue,
  ReleaseDates,
  RequestCatalogueDraft,
  RequestCatalogueUpdate,
  RequestItem,
  RequestItemState,
  RequestLogEntry,
  SearchScope,
  SeasonFolder,
  VideoRequestKind,
  ProfileAsk,
  ProfileAskDecision,
  Requester,
};

export {
  AskingProfileSchema,
  AskerNamesSchema,
  BOOK_FORMATS,
  BookFormatSchema,
  BookFormatsSchema,
  DEFAULT_RELEASE_TYPES,
  BOOK_REQUEST_KINDS,
  MEDIA_REQUEST_KINDS,
  MEDIA_REQUEST_STATES,
  MUSIC_CATALOGUE_KINDS,
  MUSIC_REQUEST_KINDS,
  RELEASE_TYPES,
  REQUEST_APPROVALS,
  REQUEST_ORIGINS,
  MEDIA_REQUEST_DECISIONS,
  REQUEST_ITEM_STATES,
  BlockedReleaseSchema,
  CalendarDateSchema,
  DOWNLOAD_STOP_NEXT,
  DownloadStopSchema,
  MediaRequestFollowSchema,
  MediaRequestRemovalSchema,
  ReleaseDatesSchema,
  CatalogueAlbumSchema,
  CatalogueEpisodeSchema,
  CatalogueSeasonSchema,
  SEASON_STANDINGS,
  SeasonStandingSchema,
  FollowedRequestSchema,
  MediaRequestAddedSchema,
  HeldAlbumSchema,
  NarrationDecisionSchema,
  NarrationSchema,
  SeriesBookSchema,
  AudibleAsinSchema,
  HeldEpisodeSchema,
  HeldInLibrarySchema,
  MediaRequestArrivalSchema,
  MediaRequestArrivalsSchema,
  MediaRequestArrivedSchema,
  MediaRequestDepartureSchema,
  MediaRequestAskSchema,
  MediaRequestChangeSchema,
  MediaRequestDecidedSchema,
  MediaRequestDecisionSchema,
  MediaRequestDraftSchema,
  MediaRequestKindSchema,
  MediaRequestPickSchema,
  OpenLibraryIdSchema,
  MediaRequestRefusalSchema,
  MediaRequestRevisionSchema,
  MediaRequestSchema,
  MediaRequestStateSchema,
  MissingSearchSchema,
  MusicBrainzIdSchema,
  MusicCatalogueHitSchema,
  ReleaseTypeSchema,
  ReleaseTypesSchema,
  RequestApprovalSchema,
  RequestOriginSchema,
  RequestCatalogueSchema,
  RequestCatalogueUpdateSchema,
  RequestItemSchema,
  RequestItemStateSchema,
  RequestLogEntrySchema,
  SearchScopeSchema,
  AlbumTrackSchema,
  SongFactsSchema,
  ProfileAskDecisionSchema,
  ProfileAskSchema,
  RequesterSchema,
  SeasonFolderSchema,
};
