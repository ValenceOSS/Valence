import { z } from 'zod';

const AUDIOBOOK_SOURCES = ['audible', 'hardcover'] as const;

const AudiobookSourceSchema = z.enum(AUDIOBOOK_SOURCES);

const AUDIOBOOK_FIELDS = [
  'title',
  'subtitle',
  'authors',
  'narrators',
  'series',
  'overview',
  'genres',
  'year',
  'publisher',
  'language',
  'cover',
  'chapters',
] as const;

const AudiobookFieldSchema = z.enum(AUDIOBOOK_FIELDS);

const AudiobookMatchSchema = z.object({
  source: AudiobookSourceSchema,
  id: z.string().min(1),
  asin: z.string().nullable(),
  title: z.string(),
  subtitle: z.string().nullable(),
  authors: z.array(z.string()),
  narrators: z.array(z.string()),
  series: z.object({ name: z.string(), position: z.number().nullable() }).nullable(),
  year: z.number().int().nullable(),
  runtimeSeconds: z.number().nonnegative().nullable(),
  language: z.string().nullable(),
  publisher: z.string().nullable(),
  coverUrl: z.string().nullable(),
  isAbridged: z.boolean(),
});

const AudiobookMatchListSchema = z.object({
  matches: z.array(AudiobookMatchSchema),
  filesSeconds: z.number().nonnegative().nullable(),
  files: z.array(z.string()).default([]),
  sources: z.array(AudiobookSourceSchema),
});

const AudiobookMatchRowSchema = z.object({
  field: AudiobookFieldSchema,
  current: z.string().nullable(),
  next: z.string().nullable(),
});

const AudiobookMatchPreviewSchema = z.object({
  match: AudiobookMatchSchema,
  rows: z.array(AudiobookMatchRowSchema),
  chapterCount: z.number().int().nonnegative(),
});

const ApplyAudiobookMatchSchema = z.object({
  source: AudiobookSourceSchema,
  id: z.string().min(1).max(200),
  fields: z.array(AudiobookFieldSchema),
  coverFrom: z.object({ source: AudiobookSourceSchema, id: z.string().min(1).max(200) }).optional(),
});

const AUDIOBOOK_MATCH_STATES = ['matched', 'review'] as const;

const AudiobookMatchStateSchema = z.enum(AUDIOBOOK_MATCH_STATES);

const AutoMatchOutcomeSchema = z.object({
  outcome: z.enum(['matched', 'review', 'none']),
  match: AudiobookMatchSchema.nullable(),
  score: z.number().min(0).max(100).nullable(),
  candidates: z.array(AudiobookMatchSchema).default([]),
  filesSeconds: z.number().nonnegative().nullable().default(null),
  files: z.array(z.string()).default([]),
});

type AudiobookSource = z.infer<typeof AudiobookSourceSchema>;
type AudiobookField = z.infer<typeof AudiobookFieldSchema>;
type AudiobookMatch = z.infer<typeof AudiobookMatchSchema>;
type AudiobookMatchList = z.infer<typeof AudiobookMatchListSchema>;
type AudiobookMatchRow = z.infer<typeof AudiobookMatchRowSchema>;
type AudiobookMatchPreview = z.infer<typeof AudiobookMatchPreviewSchema>;
type ApplyAudiobookMatch = z.infer<typeof ApplyAudiobookMatchSchema>;
type AudiobookMatchState = z.infer<typeof AudiobookMatchStateSchema>;
type AutoMatchOutcome = z.infer<typeof AutoMatchOutcomeSchema>;

export type {
  ApplyAudiobookMatch,
  AudiobookField,
  AudiobookMatch,
  AudiobookMatchList,
  AudiobookMatchPreview,
  AudiobookMatchRow,
  AudiobookMatchState,
  AudiobookSource,
  AutoMatchOutcome,
};

export {
  ApplyAudiobookMatchSchema,
  AUDIOBOOK_FIELDS,
  AUDIOBOOK_MATCH_STATES,
  AUDIOBOOK_SOURCES,
  AudiobookFieldSchema,
  AudiobookMatchListSchema,
  AudiobookMatchPreviewSchema,
  AudiobookMatchSchema,
  AudiobookMatchStateSchema,
  AudiobookSourceSchema,
  AutoMatchOutcomeSchema,
};
