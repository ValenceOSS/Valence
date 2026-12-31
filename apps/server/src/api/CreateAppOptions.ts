import type { SongAsked } from "@ValenceServer/requests/musicBrainz/describeSongForRequest";
import type { EpisodesHeard } from "@ValenceServer/screenTime/createEpisodesHeard";
import type { BookStandingStore } from "@ValenceServer/books/standings/BookStandingStore";
import type { AudiobookCatalogue } from "@ValenceServer/books/matching/AudiobookCatalogue";
import type { BookAboutFound } from "@ValenceServer/books/about/BookAboutFound";
import type { BookDetailsAsk } from "@ValenceServer/books/about/BookDetailsAsk";
import type { AudiobookDiscoveryService } from "@ValenceServer/books/discover/AudiobookDiscoveryService";
import type { Podcasts } from "@ValenceServer/podcasts/createPodcasts";
import type { RadioOptions } from "@ValenceServer/radio/RadioOptions";
import type { ArtworkNames } from "@ValenceServer/images/createArtworkNames";
import type { CataloguePerson } from "@ValenceContracts/schemas/CataloguePeople";
import type { Candidates } from "@ValenceServer/metadata/findCandidates";
import type { CatalogueSearching, CatalogueMatch } from "@ValenceServer/library/MetadataProvider";
import type { TitleListService } from "@ValenceServer/metadata/createTitleListService";
import type { BulkTitleEditor } from "@ValenceServer/metadata/createBulkTitleEditor";
import type { TitleExclusion } from "@ValenceServer/metadata/createTitleExclusion";
import type { OrphanedEditsService } from "@ValenceServer/metadata/createOrphanedEdits";
import type { TitleMetadataService } from "@ValenceServer/metadata/createTitleMetadataService";
import type { StreamService } from "@ValenceServer/streamSources/createStreamService";
import type { DeviceNotes } from "@ValenceServer/devices/DeviceNotes";
import type { AskingDevices } from "@ValenceServer/devices/createAskingDevices";
import type { ProfileLimits } from "@ValenceServer/profiles/limits/ProfileLimits";
import type { ScreenTimeNeeds } from "@ValenceServer/profiles/management/createProfileManagement";
import type { ChosenProfiles } from "@ValenceServer/profiles/ChosenProfiles";
import type { Hardware } from "@ValenceContracts/schemas/Hardware";
import type { BucketMounts } from "@ValenceServer/buckets/BucketMounts";
import type { PictureStore } from "@ValenceServer/pictures/PictureStore";
import type { HardwareTestReport } from "@ValenceContracts/schemas/HardwareTestReport";
import type { TranscodeDevice } from "@ValenceContracts/schemas/TranscodeDevice";
import type { SubtitleFinder } from "@ValenceServer/subtitles/finding/SubtitleFinder";
import type { Context } from "hono";
import type { CalendarFeedService } from "@ValenceServer/calendarFeed/CalendarFeedService";
import type { PasswordResetAsk } from "@ValenceContracts/schemas/PasswordResetRequest";
import type { ImportService } from "@ValenceServer/imports/createImportService";
import type { ImportedAccount } from "@ValenceServer/arrImport/ImportedAccount";
import type { PreTranscodingService } from "@ValenceServer/preTranscoding/PreTranscodingService";
import type { SetupLinkService } from "@ValenceServer/accounts/setupLinks/SetupLinkService";
import type { LinkStore } from "@ValenceServer/linking/LinkStore";
import type { LinkService } from "@ValenceServer/linking/LinkService";
import type { PartyBinding } from "@ValenceServer/parties/handlePartyMessage";
import type { PartyRelayHub } from "@ValenceServer/linking/parties/createPartyRelayHub";
import type { AskedAlong, LinkSharing } from "@ValenceContracts/schemas/LinkSharing";
import type { PersonScope } from "@ValenceServer/linking/content/createPersonScope";
import type { ServerPictures } from "@ValenceServer/linking/createServerPictures";
import type { LinkedChange } from "@ValenceServer/linking/createChangeTeller";
import type { SyncOutcome } from "@ValenceServer/linking/catalogue/createCatalogueSync";
import type { LinkSharingStore } from "@ValenceServer/linking/LinkSharingStore";
import type { PeerClient } from "@ValenceServer/linking/createPeerClient";
import type { PeerItem } from "@ValenceServer/linking/PeerItem";
import type { PeerSubject } from "@ValenceServer/linking/FederationReach";
import type { CataloguePage } from "@ValenceServer/linking/catalogue/CataloguePageSchema";
import type {
  AccountWithoutPasswordOutcome,
  AccountWithoutPasswordRequest,
} from "@ValenceServer/accounts/createAccountWithoutPassword";
import type { Message } from "@ValenceI18n/MessageSchema";
import type {
  FolderReach,
  QueueControl,
  TranscoderStreamedFile,
} from "@ValenceServer/transcoder/TranscoderClient";
import type { RunningJob } from "@ValenceServer/jobs/JobQueue";
import type { ValenceAuth } from "@ValenceServer/auth/Auth";
import type { SettingsStore } from "@ValenceServer/settings/ServerSettings";
import type { LibraryService } from "@ValenceServer/library/LibraryService";
import type { SubtitleService } from "@ValenceServer/subtitles/SubtitleService";
import type { ChapterTitlesService } from "@ValenceServer/chapters/ChapterTitlesService";
import type { SegmentService } from "@ValenceServer/segments/SegmentService";
import type { WatchProgressService } from "@ValenceServer/progress/WatchProgressService";
import type { DownloadService } from "@ValenceServer/downloads/DownloadService";
import type { LiveTvOptions } from "@ValenceServer/live/LiveTvOptions";
import type { FavouriteService } from "@ValenceServer/favourites/FavouriteService";
import type { HiddenService } from "@ValenceServer/hiding/HiddenService";
import type { RecentSearchStore } from "@ValenceServer/recentSearches/RecentSearchStore";
import type { HomePreferenceStore } from "@ValenceServer/home/HomePreferenceStore";
import type { RatingService } from "@ValenceServer/ratings/RatingService";
import type { ShareService } from "@ValenceServer/sharing/ShareService";
import type { ShareSessions } from "@ValenceServer/sharing/createShareSessions";
import type { PlaybackSessions } from "@ValenceServer/playback/createPlaybackSessions";
import type { PlaybackService } from "@ValenceServer/playback/PlaybackService";
import type { PresenceService } from "@ValenceServer/presence/PresenceService";
import type { UploadSessions } from "@ValenceServer/uploads/UploadSession";
import type { UploadDisk } from "@ValenceServer/uploads/UploadDisk";
import type { FolderDisk } from "@ValenceServer/folders/FolderDisk";
import type { HouseholdService } from "@ValenceServer/household/HouseholdService";
import type { SplashscreenStore } from "@ValenceServer/splashscreen/SplashscreenStore";
import type { JobDefinition } from "@ValenceServer/jobs/jobDefinitions";
import type { RequestsClient } from "@ValenceServer/requests/createRequestsClient";
import type { MediaOriginStore } from "@ValenceServer/origins/MediaOriginStore";
import type { RequestsMonitor } from "@ValenceServer/requests/createRequestsMonitor";
import type { MaintenanceService } from "@ValenceServer/maintenance/MaintenanceService";
import type { JobScheduleService } from "@ValenceServer/jobs/JobScheduleService";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { JobStall } from "@ValenceServer/jobs/createJobHealthWatch";
import type { ProfileService } from "@ValenceServer/profiles/ProfileService";
import type { BookService } from "@ValenceServer/books/createDatabaseBookService";
import type { BookDevices } from "@ValenceServer/books/createBookDevices";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import type { NotificationStore } from "@ValenceServer/notifications/NotificationStore";
import type { PushDeliveries } from "@ValenceServer/notifications/createPushDeliveries";
import type { PermissionService } from "@ValenceServer/auth/PermissionService";
import type { ApiKeyService } from "@ValenceServer/auth/ApiKeyService";
import type { WebhookStore } from "@ValenceServer/webhooks/WebhookStore";
import type { RealtimePublisher } from "@ValenceServer/realtime/RealtimePublisher";
import type { EventBus } from "@ValenceServer/events/EventBus";
import type {
  MusicCatalogueHit,
  MusicCatalogueKind,
  RequestCatalogue,
  VideoRequestKind,
} from "@ValenceContracts/schemas/MediaRequest";
import type { MissingAlbumMatcher } from "@ValenceServer/requests/missingAlbums/MissingAlbumMatcher";
import type { Discovery } from "@ValenceServer/requests/catalogue/Discovery";
import type { DiscoveredShelves } from "@ValenceServer/requests/catalogue/createDiscoveredShelves";
import type { Logger, LogStore } from "@ValenceServer/logging/Logger";
import type { JobHistoryStore } from "@ValenceServer/jobs/createJobHistoryStore";
import type { ResourceHistoryStore } from "@ValenceServer/logging/createResourceHistoryStore";
import type { HistoryService } from "@ValenceServer/history/HistoryService";
import type { OnScreenService } from "@ValenceServer/onScreen/createOnScreenService";
import type { LikenessService } from "@ValenceServer/likeness/createLikenessService";
import type { StatisticsService } from "@ValenceServer/statistics/StatisticsService";
import type { AuditService } from "@ValenceServer/audit/AuditService";
import type { BackupService } from "@ValenceServer/backups/BackupService";
import type { LibraryHealthReader } from "@ValenceServer/health/LibraryHealthReader";
import type { UpdateChecker } from "@ValenceServer/updates/UpdateChecker";
import type { VideoDevices } from "@ValenceServer/video/createVideoDevices";
import type { MusicServices } from "@ValenceServer/music/MusicServices";
import type { EndedSignIns } from "@ValenceServer/realtime/createSignedInSockets";
import type { CollectionService } from "@ValenceServer/collections/CollectionService";
import type { ReencodeService } from "@ValenceServer/reencode/ReencodeService";
import type { PluginService } from "@ValenceServer/plugins/service/createPluginService";
import type { PluginHost } from "@ValenceServer/plugins/broker/PluginHost";
import type { EmailService } from "@ValenceServer/email/EmailService";
import type { TelemetryService } from "@ValenceServer/telemetry/TelemetryService";
import type { ToneMapping } from "@ValenceContracts/schemas/ToneMapping";
import type { TrailerAddresses } from "@ValenceServer/requests/trailers/TrailerAddresses";
import type { StreamMeter } from "@ValenceServer/monitor/createStreamMeter";

type ArtefactCount = { count: number; bytes: number };

type StorageCount = {
  cache: {
    previews: ArtefactCount;
    trickplay: ArtefactCount;
    sessions: ArtefactCount;
    atMs: number;
  } | null;
  artwork: { count: number; bytes: number; atMs: number } | null;
  bookPages?: { count: number; bytes: number; atMs: number } | null;
  libraryBytes: number;
};

type CreateAppOptions = {
  auth: ValenceAuth;
  settings: SettingsStore;
  version?: string;
  stringsFolder?: string | null;
  commit?: string | undefined;
  trustedOrigins?: () => Promise<readonly string[]>;
  configuredOrigins?: readonly string[];
  callerOf?: (context: Context) => string | null;
  demoAccounts?: readonly string[];
  countUsers: () => Promise<number>;
  promoteToAdmin: (email: string) => Promise<string | null>;
  setupCode?: { matches: (typed: string) => boolean; finish?: () => Promise<void> };
  library: LibraryService;
  playback: PlaybackService;
  permissions?: PermissionService;
  history?: HistoryService;
  likeness?: LikenessService;
  onScreen?: OnScreenService;
  statistics?: StatisticsService;
  audit?: AuditService;
  backups?: BackupService;
  readLibraryHealth?: LibraryHealthReader;
  updates?: UpdateChecker;
  apiKeys?: ApiKeyService;
  webhooks?: WebhookStore;
  notifications?: NotificationStore;
  readPushPublicKey?: () => Promise<string>;
  pushDeliveries?: PushDeliveries;
  readWakesPhones?: () => Promise<boolean>;
  queueWebhookDelivery?: (subscriptionId: string, payload: string) => Promise<void>;
  banAccount?: (userId: string, reason: string) => Promise<boolean>;
  unbanAccount?: (userId: string) => Promise<boolean>;
  removeAccount?: (userId: string) => Promise<boolean>;
  isAccountBanned?: (userId: string) => Promise<boolean>;
  editAccount?: (
    userId: string,
    changes: { name?: string; email?: string | null; username?: string; discordId?: string | null },
  ) => Promise<"changed" | "missing" | "taken" | "usernameTaken">;
  setupLinks?: SetupLinkService;
  linking?: {
    service?: LinkService;
    people?: PersonScope;
    syncServer?: (id: string) => Promise<SyncOutcome | null>;
    tellChanged?: (change: LinkedChange) => Promise<void>;
    pictures?: ServerPictures;
    isReachable?: (id: string) => boolean;
    takesRequests?: (id: string) => boolean;
    ask?: (
      serverId: string,
      route: string,
      asking: { method: string; headers: Headers; body?: ArrayBuffer },
    ) => Promise<Response | null>;
    parties?: {
      binding: PartyBinding;
      hub: PartyRelayHub;
      onAskedAlong: (serverId: string, ask: AskedAlong) => Promise<void>;
    };
    store: LinkStore;
    sharing: LinkSharingStore;
    address: string;
    defaultName?: string;
    peers: PeerClient;
    subjectOf?: (subject: PeerSubject) => Promise<PeerItem | null>;
    catalogue?: (
      libraryId: string,
      after: string | null,
      sharing: LinkSharing | null,
    ) => Promise<CataloguePage | null>;
    warn?: (message: string) => void;
  };
  createAccountWithoutPassword?: (
    request: AccountWithoutPasswordRequest,
  ) => Promise<AccountWithoutPasswordOutcome>;
  readBanReason?: (userId: string) => Promise<string | null>;
  resetAccountPassword?: (userId: string, password: string) => Promise<boolean>;
  deviceNotes?: DeviceNotes;
  askingDevices?: AskingDevices;
  endAccountSessions?: (userId: string) => Promise<void>;
  endAccountSession?: (userId: string, sessionId: string) => Promise<void>;
  closeSignedInSockets?: (ended: EndedSignIns) => void;
  maintenance?: MaintenanceService;
  schedules?: JobScheduleService;
  presence?: PresenceService;
  subtitles: SubtitleService;
  subtitleFonts?: {
    list: (mediaId: string) => Promise<string[]>;
    read: (mediaId: string, name: string) => Promise<ArrayBuffer | null>;
  };
  segments: SegmentService;
  progress: WatchProgressService;
  downloads?: DownloadService;
  favourites: FavouriteService;
  liveTv?: LiveTvOptions;
  radio?: RadioOptions;
  podcasts?: Podcasts;
  audiobookDiscovery?: AudiobookDiscoveryService;
  hiding?: HiddenService;
  recentSearches?: RecentSearchStore;
  homePreferences?: HomePreferenceStore;
  ratings: RatingService;
  shares?: ShareService;
  calendarFeeds?: CalendarFeedService;
  shareSessions?: ShareSessions;
  playbackSessions?: PlaybackSessions;
  profiles?: ProfileService;
  chosenProfiles?: ChosenProfiles;
  profileLimits?: ProfileLimits;
  screenTime?: ScreenTimeNeeds;
  episodesHeard?: EpisodesHeard;
  households?: HouseholdService;
  splashscreen?: SplashscreenStore;
  brandLogo?: PictureStore;
  onBrandRenamed?: (name: string | null) => void;
  unlockSecret?: string;
  buckets?: BucketMounts;
  books?: BookService;
  audiobookCatalogue?: AudiobookCatalogue;
  chapterTitles?: ChapterTitlesService;
  onChaptersWanted?: () => void;
  canListenForChapters?: () => Promise<boolean>;
  bookDetails?: (ask: BookDetailsAsk) => Promise<BookAboutFound | null>;
  titleMetadata?: TitleMetadataService;
  titleList?: TitleListService;
  bulkTitles?: BulkTitleEditor;
  titleExclusion?: TitleExclusion;
  orphanedEdits?: OrphanedEditsService;
  findCandidates?: (asked: CatalogueSearching) => Promise<Candidates>;
  findCataloguePeople?: (name: string) => Promise<CataloguePerson[]>;
  streamBookFile?: (path: string, range: string | null) => Promise<TranscoderStreamedFile | null>;
  music?: MusicServices;
  collections?: CollectionService;
  videoDevices?: VideoDevices;
  bookDevices?: BookDevices;
  bookStandings?: BookStandingStore;
  reencodes?: ReencodeService;
  onReencodeQueued?: () => void;
  preTranscoding?: PreTranscodingService;
  promoteProfile?: (request: {
    profileId: string;
    email: string;
    password: string;
  }) => Promise<
    | { kind: "promoted"; profile: ViewerProfile }
    | { kind: "taken" }
    | { kind: "missing" }
    | { kind: "failed" }
  >;
  discordIdOf?: (userId: string) => Promise<string | null>;
  listUsers?: () => Promise<
    {
      id: string;
      name: string;
      email: string;
      role: string | null;
      createdAt: string;
      username?: string | null;
      discordId?: string | null;
      canSignIn?: boolean;
      lastSignedInAt?: string | null;
    }[]
  >;
  capabilities?: () => Promise<{
    ffmpegVersion: string;
    ffmpegSupported?: boolean;
    hardwareAccels: string[];
    concurrentRenders?: number;
    toneMapping?: ToneMapping;
    hardwareToneMaps?: string[];
    chains?: {
      accel: string;
      shape: "preview" | "sheet" | "transcode";
      bitDepth: number;
      works: boolean;
      reason: string | null;
    }[];
  }>;
  hardware?: () => Promise<Hardware | null>;
  testHardware?: (accel: string) => Promise<HardwareTestReport | null>;
  transcodeDevices?: () => Promise<TranscodeDevice[]>;
  placeDevices?: () => Promise<void>;
  folderReach?: (folders: readonly string[]) => Promise<FolderReach[] | null>;
  monitor?: () => Promise<JsonValue>;
  stalledJobs?: () => (JobStall & { label: Message })[];
  artworkUsage?: () => { count: number; bytes: number; atMs: number } | null;
  bookPageUsage?: () => { count: number; bytes: number; atMs: number } | null;
  libraryBytes?: () => Promise<number>;
  measureStorage?: () => Promise<StorageCount>;
  readImage?: (
    url: string,
    width?: number,
  ) => Promise<{ body: ArrayBuffer; contentType: string } | null>;
  artworkNames?: ArtworkNames;
  artworkAddress?: string;
  folderDisk?: FolderDisk;
  serverFolders?: readonly string[];
  uploadDisk?: UploadDisk;
  uploadSessions?: UploadSessions;
  mediaOrigins?: MediaOriginStore;
  isTranscoderReachable?: () => Promise<boolean>;
  transcoderAddress?: string;
  listRunningJobs?: () => RunningJob[];
  jobDefinitions?: readonly JobDefinition[];
  requests?: RequestsMonitor | null;
  requestsClient?: RequestsClient | null;
  streaming?: {
    service: StreamService;
    libraryId: () => Promise<string>;
    isStreamed: (mediaId: string) => Promise<boolean>;
  } | null;
  cancelJob?: (jobId: string) => Promise<boolean>;
  jobPausing?: {
    pause: (jobId: string) => boolean;
    resume: (jobId: string) => boolean;
    pauseAll: () => void;
    resumeAll: () => void;
    isPaused: (jobId: string) => boolean;
  } | null;
  controlQueue?: QueueControl | null;
  searchCatalogue?: (query: string, kind: "tv" | "movie") => Promise<CatalogueMatch[]>;
  describeForRequest?: (tmdbId: number, kind: VideoRequestKind) => Promise<RequestCatalogue | null>;
  seriesOfTvdbId?: (tvdbId: number) => Promise<number | null>;
  importedAccounts?: () => Promise<ImportedAccount[]>;
  describeMusicForRequest?: (
    musicBrainzId: string,
    kind: MusicCatalogueKind,
  ) => Promise<RequestCatalogue | null>;
  describeSongForRequest?: (asked: SongAsked) => Promise<RequestCatalogue | null>;
  describeBookForRequest?: (openLibraryId: number) => Promise<RequestCatalogue | null>;
  describeAudiobookForRequest?: (asin: string) => Promise<RequestCatalogue | null>;
  describeBookSeriesForRequest?: (seriesAsin: string) => Promise<RequestCatalogue | null>;
  searchMusicCatalogue?: (query: string, kind: MusicCatalogueKind) => Promise<MusicCatalogueHit[]>;
  missingAlbums?: MissingAlbumMatcher;
  discovery?: Discovery;
  discoveredShelves?: DiscoveredShelves;
  trailers?: TrailerAddresses;
  realtime?: RealtimePublisher;
  requestsHeard?: { listen: (listener: () => void) => void };
  logs?: LogStore;
  log?: Logger;
  jobHistory?: JobHistoryStore;
  resourceHistory?: ResourceHistoryStore;
  streamMeter?: StreamMeter;
  events?: EventBus;
  plugins?: (requests: PluginHost["requests"]) => PluginService;
  imports?: ImportService;
  email?: EmailService;
  telemetry?: TelemetryService;
  subtitleFinder?: SubtitleFinder;
  requestPasswordReset?: (ask: PasswordResetAsk, redirectTo: string) => Promise<void>;
  onNamesChanged?: () => void;
  sayALinkWasWithdrawn?: (told: {
    accountId: string;
    profileId: string | null;
    title: string;
    byName: string;
  }) => Promise<void>;
};

export type { ArtefactCount, CreateAppOptions, StorageCount };
