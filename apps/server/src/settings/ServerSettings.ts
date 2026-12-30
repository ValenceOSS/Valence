import {
  SUBTITLE_DEFAULTS,
  SubtitleSettingsSchema,
} from "@ValenceContracts/schemas/SubtitleSettings";
import { LibraryLocksSchema } from "@ValenceContracts/schemas/LibraryLock";
import { StoredBucketsSchema } from "@ValenceContracts/schemas/Bucket";
import { BrandSettingsSchema } from "@ValenceContracts/schemas/Brand";
import { StreamLimitsSchema } from "@ValenceContracts/schemas/StreamLimit";
import { z } from "zod";
import { AllowedAppsSchema, EVERY_APP_ALLOWED } from "@ValenceContracts/schemas/AllowedApps";
import { PreviewQualitySchema } from "@ValenceContracts/schemas/PreviewQuality";
import { RoundnessSchema } from "@ValenceContracts/schemas/Roundness";
import { SpokenLanguageSchema } from "@ValenceContracts/schemas/SpokenLanguage";
import { DEFAULT_RELEASE_TYPES, ReleaseTypesSchema } from "@ValenceContracts/schemas/MediaRequest";
import {
  PRE_TRANSCODING_DEFAULTS,
  PreTranscodingSettingsSchema,
} from "@ValenceContracts/schemas/PreTranscoding";
import { SEERR_DEFAULTS, SeerrSettingsSchema } from "@ValenceContracts/schemas/SeerrLink";
import {
  MUSICBRAINZ_SERVER_DEFAULTS,
  MusicBrainzServerSchema,
} from "@ValenceContracts/schemas/MusicBrainzServer";
import {
  PRE_ROLL_DEFAULTS,
  PreRollSettingsSchema,
} from "@ValenceContracts/schemas/PreRollSettings";
import {
  CHAPTER_SETTINGS_DEFAULTS,
  ChapterSettingsSchema,
} from "@ValenceContracts/schemas/ChapterSettings";
import { EMAIL_DEFAULTS, EmailSettingsSchema } from "@ValenceContracts/schemas/EmailSettings";
import { WayInMessageSchema } from "@ValenceContracts/schemas/WayInMessage";
import {
  HardwareDeviceSettingsSchema,
  WhenDevicesFullSchema,
} from "@ValenceContracts/schemas/DevicePlacement";
import { AnnouncementSchema } from "@ValenceContracts/schemas/Announcement";
import { LINK_SETTINGS_DEFAULTS, LinkSettingsSchema } from "@ValenceServer/linking/LinkSettings";
import { withBazarrScores } from "@ValenceServer/settings/withBazarrScores";
import { withPreTranscodeTargets } from "@ValenceServer/settings/withPreTranscodeTargets";

const ServerSettingsSchema = z.object({
  trustedOrigins: z.array(z.string().url()),
  cookieSecure: z.boolean(),
  setupCompletedAt: z.string().datetime().nullable(),
  setupFlow: z.enum(["open", "finished"]).default("finished"),
  catalogueApiKey: z.string().default(""),
  hardwareAccel: z.string().default(""),
  spreadAcrossDevices: z.boolean().default(false),
  hardwareDevices: HardwareDeviceSettingsSchema.default([]),
  whenDevicesFull: WhenDevicesFullSchema.default("software"),
  previewQuality: PreviewQualitySchema.default("high"),
  usesKeyframeThumbnails: z.boolean().default(false),
  showsProfilesBeforeSignIn: z.boolean().default(true),
  allowedApps: AllowedAppsSchema.default(EVERY_APP_ALLOWED),
  seededJobTriggerKinds: z.array(z.string()).default([]),
  seededRoleNames: z.array(z.string()).default([]),
  pushPublicKey: z.string().default(""),
  pushPrivateKey: z.string().default(""),
  usesPushRelay: z.boolean().default(false),
  pushRelayServerId: z.string().default(""),
  pushRelayCredential: z.string().default(""),
  pushRelayCredentialExpiresAt: z.string().datetime().nullable().default(null),
  mediaDigestReadTo: z.string().datetime().nullable().default(null),
  jobsTimezone: z.string().default(""),
  certificationRegion: z.string().length(2).toUpperCase().default("GB"),
  fetchesCatalogueTrailers: z.boolean().default(false),
  playsCatalogueTrailers: z.boolean().default(false),
  showsCalendar: z.boolean().default(false),
  usesShortSegments: z.boolean().default(true),
  playsEpisodesGapless: z.boolean().default(true),
  fetchesMusicDetails: z.boolean().default(false),
  audioDbKey: z.string().default(""),
  omdbKey: z.string().default(""),
  fanartKey: z.string().default(""),
  klipyKey: z.string().default(""),
  lastFmKey: z.string().default(""),
  musicBrainz: MusicBrainzServerSchema.default(MUSICBRAINZ_SERVER_DEFAULTS),
  youTubeKey: z.string().default(""),
  hardcoverKey: z.string().default(""),
  ownerAccountId: z.string().default(""),
  splashscreenFile: z.string().nullable().default(null),
  libraryLocks: LibraryLocksSchema.default({}),
  buckets: StoredBucketsSchema.default([]),
  brandLogoFile: z.string().nullable().default(null),
  brand: BrandSettingsSchema.default({ name: null, accent: null, description: null }),
  wayInMessage: WayInMessageSchema.nullable().default(null),
  announcement: AnnouncementSchema.nullable().default(null),
  streamLimits: StreamLimitsSchema.default({ accounts: {}, roles: {} }),
  reencodesAwaitingReviewCap: z.number().int().positive().max(50).default(5),
  requestReleaseTypes: ReleaseTypesSchema.default([...DEFAULT_RELEASE_TYPES]),
  controlsConnectedApps: z.boolean().default(false),
  findsFaces: z.boolean().default(false),
  findsSongs: z.boolean().default(false),
  roundness: RoundnessSchema.default("default"),
  language: SpokenLanguageSchema.nullable().catch(null).default(null),
  hiddenAlerts: z.array(z.string()).default([]),
  keepsDownloadsForDays: z.number().int().nonnegative().max(3650).default(14),
  preTranscoding: z
    .preprocess(withPreTranscodeTargets, PreTranscodingSettingsSchema)
    .default(PRE_TRANSCODING_DEFAULTS),
  seerr: SeerrSettingsSchema.default(SEERR_DEFAULTS),
  email: EmailSettingsSchema.default(EMAIL_DEFAULTS),
  subtitles: z.preprocess(withBazarrScores, SubtitleSettingsSchema).default(SUBTITLE_DEFAULTS),
  linking: LinkSettingsSchema.default(LINK_SETTINGS_DEFAULTS),
  chapters: ChapterSettingsSchema.default(CHAPTER_SETTINGS_DEFAULTS),
  preRoll: PreRollSettingsSchema.default(PRE_ROLL_DEFAULTS),
  pluginTrustedKeys: z.array(z.object({ id: z.string(), publicKey: z.string() })).default([]),
  telemetryEnabled: z.boolean().default(false),
  telemetryInstallId: z.union([z.literal(""), z.string().uuid()]).default(""),
});

type ServerSettings = z.infer<typeof ServerSettingsSchema>;

type SettingsStore = {
  read: () => Promise<ServerSettings>;
  write: (patch: Partial<ServerSettings>) => Promise<ServerSettings>;
};

const SETTINGS_KEY = "server";

export type { ServerSettings, SettingsStore };

export { ServerSettingsSchema, SETTINGS_KEY };
