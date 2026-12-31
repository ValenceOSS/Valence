import { z } from "zod";
import { AnimeAudioPolicySchema } from "@ValenceContracts/schemas/AnimeAudioPolicy";
import { MessageSchema } from "@ValenceI18n/MessageSchema";
import {
  MusicQualitySchema,
  ParsedReleaseSchema,
  ReleaseSourceSchema,
  ResolutionSchema,
} from "@ValenceContracts/schemas/ParsedRelease";
import type { ReleaseSource, Resolution } from "@ValenceContracts/schemas/ParsedRelease";

const PROFILE_KINDS = ["video", "music"] as const;

const ProfileKindSchema = z.enum(PROFILE_KINDS);

const RELEASE_WAITS = ["cinemas", "digital", "physical"] as const;

const ReleaseWaitSchema = z.enum(RELEASE_WAITS);

const VIDEO_QUALITIES = [
  { source: "remux", resolution: "2160p" },
  { source: "bluray", resolution: "2160p" },
  { source: "webdl", resolution: "2160p" },
  { source: "webrip", resolution: "2160p" },
  { source: "hdtv", resolution: "2160p" },
  { source: "remux", resolution: "1080p" },
  { source: "bluray", resolution: "1080p" },
  { source: "webdl", resolution: "1080p" },
  { source: "webrip", resolution: "1080p" },
  { source: "hdtv", resolution: "1080p" },
  { source: "bluray", resolution: "720p" },
  { source: "webdl", resolution: "720p" },
  { source: "webrip", resolution: "720p" },
  { source: "hdtv", resolution: "720p" },
  { source: "bluray", resolution: "576p" },
  { source: "dvd", resolution: "576p" },
  { source: "bluray", resolution: "480p" },
  { source: "webdl", resolution: "480p" },
  { source: "webrip", resolution: "480p" },
  { source: "hdtv", resolution: "480p" },
  { source: "dvd", resolution: "480p" },
] as const satisfies readonly { source: ReleaseSource; resolution: Resolution }[];

const VIDEO_QUALITY_IDS = [
  "remux-2160p",
  "bluray-2160p",
  "webdl-2160p",
  "webrip-2160p",
  "hdtv-2160p",
  "remux-1080p",
  "bluray-1080p",
  "webdl-1080p",
  "webrip-1080p",
  "hdtv-1080p",
  "bluray-720p",
  "webdl-720p",
  "webrip-720p",
  "hdtv-720p",
  "bluray-576p",
  "dvd-576p",
  "bluray-480p",
  "webdl-480p",
  "webrip-480p",
  "hdtv-480p",
  "dvd-480p",
  "telesync",
  "cam",
] as const;

const VideoQualityIdSchema = z.enum(VIDEO_QUALITY_IDS);

const DEFAULT_VIDEO_QUALITIES = [
  "remux-1080p",
  "bluray-1080p",
  "webdl-1080p",
  "webrip-1080p",
  "hdtv-1080p",
  "bluray-720p",
  "webdl-720p",
  "webrip-720p",
  "hdtv-720p",
] as const satisfies readonly (typeof VIDEO_QUALITY_IDS)[number][];

const QualitySizeSchema = z.object({
  source: ReleaseSourceSchema,
  resolution: ResolutionSchema,
  minMb: z.number().nonnegative().nullable(),
  maxMb: z.number().positive().nullable(),
});

const RECOMMENDED_QUALITY_SIZES: readonly z.infer<typeof QualitySizeSchema>[] = [
  { source: "remux", resolution: "2160p", minMb: 11244, maxMb: null },
  { source: "bluray", resolution: "2160p", minMb: 5676, maxMb: null },
  { source: "webdl", resolution: "2160p", minMb: 1500, maxMb: null },
  { source: "webrip", resolution: "2160p", minMb: 1500, maxMb: null },
  { source: "hdtv", resolution: "2160p", minMb: 1500, maxMb: null },
  { source: "remux", resolution: "1080p", minMb: 4146, maxMb: null },
  { source: "bluray", resolution: "1080p", minMb: 3024, maxMb: null },
  { source: "webdl", resolution: "1080p", minMb: 750, maxMb: null },
  { source: "webrip", resolution: "1080p", minMb: 750, maxMb: null },
  { source: "hdtv", resolution: "1080p", minMb: 900, maxMb: null },
  { source: "bluray", resolution: "720p", minMb: 1026, maxMb: null },
  { source: "webdl", resolution: "720p", minMb: 600, maxMb: null },
  { source: "webrip", resolution: "720p", minMb: 600, maxMb: null },
  { source: "hdtv", resolution: "720p", minMb: 600, maxMb: null },
];

const WordsSchema = z.array(z.string().trim().min(1).max(100)).max(50);

const FORMAT_CONDITION_KINDS = [
  "words",
  "group",
  "codec",
  "hdr",
  "source",
  "resolution",
  "language",
  "size",
] as const;

const FormatConditionSchema = z.object({
  kind: z.enum(FORMAT_CONDITION_KINDS),
  value: z.string().trim().min(1).max(200),
  isNegated: z.boolean().default(false),
  isRequired: z.boolean().default(false),
});

const CustomFormatSchema = z.object({
  name: z.string().trim().min(1).max(80),
  score: z.number().int().min(-100_000).max(100_000),
  conditions: z.array(FormatConditionSchema).min(1).max(20),
});

const FormatScoreSchema = z.number().int().min(-1_000_000).max(1_000_000);

const HoldersSchema = z.array(z.string().min(1)).max(200);

const QualityProfileSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(80),
  kind: ProfileKindSchema,
  qualities: z.array(VideoQualityIdSchema),
  musicQualities: z.array(MusicQualitySchema),
  smallestMb: z.number().nonnegative().nullable(),
  largestMb: z.number().positive().nullable(),
  sizes: z.array(QualitySizeSchema),
  preferredWords: z.array(z.string()),
  requiredWords: z.array(z.string()),
  bannedWords: z.array(z.string()),
  formats: z.array(CustomFormatSchema),
  minFormatScore: FormatScoreSchema,
  upgradeUntilFormatScore: FormatScoreSchema.nullable(),
  isUpgrading: z.boolean(),
  releaseWait: ReleaseWaitSchema,
  cutoff: VideoQualityIdSchema.nullable(),
  upgradeUntilMusicQuality: MusicQualitySchema.nullable(),
  libraryIds: z.array(z.string()),
  preferredLanguage: z.string().nullable(),
  animeAudio: AnimeAudioPolicySchema.default("subbed"),
  isDefault: z.boolean(),
  isFallback: z.boolean().default(false),
  roleIds: z.array(z.string()),
  accountIds: z.array(z.string()),
  position: z.number().int().nonnegative().default(0),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

const QualityProfileOrderSchema = z.object({ ids: z.array(z.string().uuid()).min(1) });

const QualityProfileDraftSchema = z.object({
  name: z.string().trim().min(1).max(80),
  kind: ProfileKindSchema,
  qualities: z
    .array(VideoQualityIdSchema)
    .max(VIDEO_QUALITY_IDS.length)
    .default([...DEFAULT_VIDEO_QUALITIES]),
  musicQualities: z.array(MusicQualitySchema).max(10).default(["flac", "mp3-320", "mp3-v0"]),
  smallestMb: z.number().nonnegative().nullable().default(null),
  largestMb: z.number().positive().nullable().default(null),
  sizes: z
    .array(QualitySizeSchema)
    .max(60)
    .default([...RECOMMENDED_QUALITY_SIZES]),
  preferredWords: WordsSchema.default([]),
  requiredWords: WordsSchema.default([]),
  bannedWords: WordsSchema.default([]),
  formats: z.array(CustomFormatSchema).max(50).default([]),
  minFormatScore: FormatScoreSchema.default(0),
  upgradeUntilFormatScore: FormatScoreSchema.nullable().default(null),
  isUpgrading: z.boolean().default(false),
  releaseWait: ReleaseWaitSchema.default("digital"),
  cutoff: VideoQualityIdSchema.nullable().default(null),
  upgradeUntilMusicQuality: MusicQualitySchema.nullable().default(null),
  libraryIds: z.array(z.string().min(1)).max(100).default([]),
  preferredLanguage: z.string().min(2).max(8).nullable().default(null),
  animeAudio: AnimeAudioPolicySchema.default("subbed"),
  isDefault: z.boolean().default(false),
  isFallback: z.boolean().default(false),
  roleIds: HoldersSchema.default([]),
  accountIds: HoldersSchema.default([]),
});

const QualityProfileChangeSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  kind: ProfileKindSchema.optional(),
  qualities: z.array(VideoQualityIdSchema).max(VIDEO_QUALITY_IDS.length).optional(),
  musicQualities: z.array(MusicQualitySchema).max(10).optional(),
  smallestMb: z.number().nonnegative().nullable().optional(),
  largestMb: z.number().positive().nullable().optional(),
  sizes: z.array(QualitySizeSchema).max(60).optional(),
  preferredWords: WordsSchema.optional(),
  requiredWords: WordsSchema.optional(),
  bannedWords: WordsSchema.optional(),
  formats: z.array(CustomFormatSchema).max(50).optional(),
  minFormatScore: FormatScoreSchema.optional(),
  upgradeUntilFormatScore: FormatScoreSchema.nullable().optional(),
  isUpgrading: z.boolean().optional(),
  releaseWait: ReleaseWaitSchema.optional(),
  cutoff: VideoQualityIdSchema.nullable().optional(),
  upgradeUntilMusicQuality: MusicQualitySchema.nullable().optional(),
  libraryIds: z.array(z.string().min(1)).max(100).optional(),
  preferredLanguage: z.string().min(2).max(8).nullable().optional(),
  animeAudio: AnimeAudioPolicySchema.optional(),
  isDefault: z.boolean().optional(),
  isFallback: z.boolean().optional(),
  roleIds: HoldersSchema.optional(),
  accountIds: HoldersSchema.optional(),
});

const ProfileChoiceSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  kind: ProfileKindSchema,
});

const ProfileOrderSchema = z.object({ ids: z.array(z.string().uuid()).min(1).max(200) });

const ProfilesOnOfferSchema = z.object({
  choices: z.array(ProfileChoiceSchema),
  forcedId: z.string().uuid().nullable(),
});

const JudgementSchema = z.object({
  releaseId: z.string(),
  parsed: ParsedReleaseSchema,
  quality: z.number().int().nonnegative().default(0),
  score: z.number(),
  isRejected: z.boolean(),
  isInAnotherLanguage: z.boolean().optional(),
  rejections: z.array(MessageSchema),
  reasons: z.array(MessageSchema),
  holds: z
    .array(z.object({ season: z.number().int().nonnegative(), episode: z.number().int() }))
    .max(5000)
    .optional(),
  narration: z.string().nullish(),
});

type ProfileKind = (typeof PROFILE_KINDS)[number];
type ReleaseWait = (typeof RELEASE_WAITS)[number];
type ProfileChoice = z.infer<typeof ProfileChoiceSchema>;
type ProfilesOnOffer = z.infer<typeof ProfilesOnOfferSchema>;
type ProfileOrder = z.infer<typeof ProfileOrderSchema>;
type QualitySize = z.infer<typeof QualitySizeSchema>;
type QualityProfile = z.infer<typeof QualityProfileSchema>;
type QualityProfileDraft = z.input<typeof QualityProfileDraftSchema>;
type QualityProfileChange = z.input<typeof QualityProfileChangeSchema>;
type Judgement = z.infer<typeof JudgementSchema>;
type VideoQualityId = (typeof VIDEO_QUALITY_IDS)[number];
type CustomFormat = z.infer<typeof CustomFormatSchema>;
type FormatCondition = z.infer<typeof FormatConditionSchema>;
type FormatConditionKind = (typeof FORMAT_CONDITION_KINDS)[number];

export type {
  CustomFormat,
  FormatCondition,
  FormatConditionKind,
  Judgement,
  ProfileChoice,
  ProfileKind,
  ProfileOrder,
  ProfilesOnOffer,
  QualityProfile,
  QualityProfileChange,
  QualityProfileDraft,
  QualitySize,
  ReleaseWait,
  VideoQualityId,
};

export {
  DEFAULT_VIDEO_QUALITIES,
  FORMAT_CONDITION_KINDS,
  PROFILE_KINDS,
  RECOMMENDED_QUALITY_SIZES,
  RELEASE_WAITS,
  VIDEO_QUALITIES,
  CustomFormatSchema,
  FormatConditionSchema,
  VIDEO_QUALITY_IDS,
  JudgementSchema,
  ProfileChoiceSchema,
  ProfileKindSchema,
  ProfileOrderSchema,
  ProfilesOnOfferSchema,
  QualityProfileChangeSchema,
  QualityProfileDraftSchema,
  QualityProfileOrderSchema,
  QualityProfileSchema,
  QualitySizeSchema,
  ReleaseWaitSchema,
  VideoQualityIdSchema,
};
