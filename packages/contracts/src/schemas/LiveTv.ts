import { z } from 'zod';
import { MessageSchema } from '@ValenceI18n/MessageSchema';

const LIVE_SOURCE_KINDS = [
  'stream',
  'playlistUrl',
  'playlistFile',
  'tuner',
  'embed',
  'xtream',
] as const;

const LiveSourceKindSchema = z.enum(LIVE_SOURCE_KINDS);

const MOST_PLAYLIST_BYTES = 20 * 1024 * 1024;

const LIVE_HEALTHS = [
  'onAir',
  'offAir',
  'refused',
  'gone',
  'unreachable',
  'notAStream',
  'unsure',
] as const;

const LiveHealthSchema = z.enum(LIVE_HEALTHS);

const LiveAddressSchema = z
  .string()
  .trim()
  .url()
  .max(2000)
  .refine((address) => /^(https?|rtmp|rtsp|udp|rtp):\/\//iu.test(address));

const PageAddressSchema = z
  .string()
  .trim()
  .url()
  .max(2000)
  .refine((address) => /^https?:\/\//iu.test(address));

const GuideAddressesSchema = z
  .string()
  .trim()
  .max(4000)
  .refine((addresses) =>
    addresses
      .split(/[\s,]+/u)
      .filter((address) => address !== '')
      .every((address) => LiveAddressSchema.safeParse(address).success),
  )
  .transform((addresses) => {
    const listed = addresses.split(/[\s,]+/u).filter((address) => address !== '');

    return listed.length === 0 ? null : listed.join(' ');
  });

const XTREAM_STATUSES = ['active', 'expired', 'disabled', 'unknown'] as const;

const XtreamAccountSchema = z.object({
  status: z.enum(XTREAM_STATUSES),
  expiresAt: z.string().datetime().nullable(),
  maxConnections: z.number().int().nonnegative().nullable(),
  activeConnections: z.number().int().nonnegative().nullable().default(null),
});

const XtreamUserAgentSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .regex(/^[\x20-\x7E]+$/u);

const XtreamLoginSchema = z.object({
  address: PageAddressSchema,
  username: z.string().trim().min(1).max(200),
  password: z.string().min(1).max(200),
  userAgent: XtreamUserAgentSchema.nullable().optional(),
});

const XtreamCategoryIdsSchema = z.array(z.string().min(1).max(64)).max(20_000);

const XTREAM_STREAM_FORMATS = ['ts', 'hls'] as const;

const XtreamStreamFormatSchema = z.enum(XTREAM_STREAM_FORMATS);

const XtreamCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  channelCount: z.number().int().nonnegative(),
  isAdult: z.boolean().default(false),
});

const XtreamCategoriesSchema = z.object({
  account: XtreamAccountSchema,
  categories: z.array(XtreamCategorySchema),
  chosen: z.array(z.string()).nullable(),
});

const LiveSourceSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  kind: LiveSourceKindSchema,
  address: z.string().nullable(),
  guideUrl: z.string().nullable(),
  logoUrl: z.string().nullable(),
  hasPicture: z.boolean().default(false),
  channelCount: z.number().int().nonnegative(),
  refreshedAt: z.string().datetime().nullable(),
  problem: MessageSchema.nullable(),
  username: z.string().nullable().default(null),
  categoryIds: z.array(z.string()).nullable().default(null),
  account: XtreamAccountSchema.nullable().default(null),
  userAgent: z.string().nullable().default(null),
  streamFormat: XtreamStreamFormatSchema.nullable().default(null),
});

const NewLiveSourceSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('stream'),
    name: z.string().trim().min(1).max(100),
    address: LiveAddressSchema,
    logoUrl: LiveAddressSchema.nullable().default(null),
    guideUrl: GuideAddressesSchema.nullable().default(null),
  }),
  z.object({
    kind: z.literal('playlistUrl'),
    name: z.string().trim().min(1).max(100),
    address: LiveAddressSchema,
    guideUrl: GuideAddressesSchema.nullable().default(null),
  }),
  z.object({
    kind: z.literal('playlistFile'),
    name: z.string().trim().min(1).max(100),
    playlist: z.string().min(1).max(MOST_PLAYLIST_BYTES),
    guideUrl: GuideAddressesSchema.nullable().default(null),
  }),
  z.object({
    kind: z.literal('tuner'),
    name: z.string().trim().min(1).max(100),
    address: LiveAddressSchema,
    guideUrl: GuideAddressesSchema.nullable().default(null),
  }),
  z.object({
    kind: z.literal('embed'),
    name: z.string().trim().min(1).max(100),
    address: PageAddressSchema,
    logoUrl: PageAddressSchema.nullable().default(null),
    guideUrl: GuideAddressesSchema.nullable().default(null),
  }),
  XtreamLoginSchema.extend({
    kind: z.literal('xtream'),
    name: z.string().trim().min(1).max(100),
    categoryIds: XtreamCategoryIdsSchema.nullable().default(null),
    guideUrl: GuideAddressesSchema.nullable().default(null),
  }),
]);

const LiveGuideChangeSchema = z.object({ guideUrl: GuideAddressesSchema.nullable() });

const LiveSourceChangeSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  address: z.string().trim().min(1).max(2048).optional(),
  playlist: z.string().min(1).max(MOST_PLAYLIST_BYTES).optional(),
  logoUrl: z.string().trim().min(1).max(2048).nullable().optional(),
  username: z.string().trim().min(1).max(200).optional(),
  password: z.string().min(1).max(200).optional(),
  categoryIds: XtreamCategoryIdsSchema.nullable().optional(),
  userAgent: XtreamUserAgentSchema.nullable().optional(),
  streamFormat: XtreamStreamFormatSchema.optional(),
});

const LiveChannelSchema = z.object({
  id: z.string().uuid(),
  sourceId: z.string().uuid(),
  number: z.string().nullable(),
  name: z.string(),
  group: z.string().nullable(),
  region: z.string().length(2).nullable(),
  health: LiveHealthSchema.nullable(),
  checkedAt: z.string().datetime().nullable(),
  hasLogo: z.boolean(),
  isFavourite: z.boolean(),
  isEmbedded: z.boolean().default(false),
  isAdult: z.boolean().default(false),
  archiveDays: z.number().int().positive().nullable().default(null),
  guideOffsetMinutes: z.number().int().optional(),
});

const LiveProgrammeSchema = z.object({
  channelId: z.string().uuid(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  title: z.string(),
  subtitle: z.string().nullable(),
  description: z.string().nullable(),
  category: z.string().nullable(),
});

const LiveGuideSchema = z.object({
  hasProxy: z.boolean().default(false),
  channels: z.array(LiveChannelSchema),
  programmes: z.array(LiveProgrammeSchema),
});

const LiveSourcesSchema = z.object({ sources: z.array(LiveSourceSchema) });

const LiveRecordingSchema = z.object({
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  title: z.string(),
  description: z.string().nullable(),
});

const LiveRecordingsSchema = z.object({ recordings: z.array(LiveRecordingSchema) });

const LiveLeavingSchema = z.object({
  channelId: z.string().uuid(),
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime().optional(),
});

const LiveWatchAskSchema = z.object({ leaving: LiveLeavingSchema.nullable().default(null) });

const LiveRecordingAskSchema = LiveWatchAskSchema.extend({
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
});

const LiveStreamSchema = z.union([
  z.object({ manifestUrl: z.string() }),
  z.object({ embedUrl: z.string() }),
]);

type LiveSourceKind = z.infer<typeof LiveSourceKindSchema>;
type LiveHealth = z.infer<typeof LiveHealthSchema>;
type LiveSource = z.infer<typeof LiveSourceSchema>;
type XtreamStreamFormat = z.infer<typeof XtreamStreamFormatSchema>;
type NewLiveSource = z.infer<typeof NewLiveSourceSchema>;
type LiveChannel = z.infer<typeof LiveChannelSchema>;
type LiveProgramme = z.infer<typeof LiveProgrammeSchema>;
type LiveGuide = z.infer<typeof LiveGuideSchema>;
type LiveStream = z.infer<typeof LiveStreamSchema>;
type LiveRecording = z.infer<typeof LiveRecordingSchema>;
type LiveLeaving = z.infer<typeof LiveLeavingSchema>;

type LiveSourceChange = z.infer<typeof LiveSourceChangeSchema>;
type XtreamAccount = z.infer<typeof XtreamAccountSchema>;
type XtreamCategories = z.infer<typeof XtreamCategoriesSchema>;
type XtreamCategory = z.infer<typeof XtreamCategorySchema>;
type XtreamLogin = z.infer<typeof XtreamLoginSchema>;

export type {
  LiveSourceChange,
  LiveChannel,
  LiveGuide,
  LiveHealth,
  LiveLeaving,
  LiveProgramme,
  LiveRecording,
  LiveSource,
  LiveSourceKind,
  LiveStream,
  NewLiveSource,
  XtreamAccount,
  XtreamCategories,
  XtreamCategory,
  XtreamLogin,
  XtreamStreamFormat,
};

export {
  LIVE_HEALTHS,
  LIVE_SOURCE_KINDS,
  LiveHealthSchema,
  GuideAddressesSchema,
  LiveAddressSchema,
  LiveChannelSchema,
  LiveGuideChangeSchema,
  LiveSourceChangeSchema,
  LiveGuideSchema,
  LiveProgrammeSchema,
  LiveRecordingAskSchema,
  LiveRecordingSchema,
  LiveRecordingsSchema,
  LiveSourceKindSchema,
  LiveWatchAskSchema,
  LiveSourceSchema,
  LiveSourcesSchema,
  LiveStreamSchema,
  MOST_PLAYLIST_BYTES,
  NewLiveSourceSchema,
  PageAddressSchema,
  XTREAM_STATUSES,
  XtreamAccountSchema,
  XtreamCategoriesSchema,
  XtreamCategoryIdsSchema,
  XtreamLoginSchema,
  XTREAM_STREAM_FORMATS,
  XtreamStreamFormatSchema,
  XtreamUserAgentSchema,
};
