import { z } from 'zod';

const ChapterSettingsSchema = z.object({
  prefersFound: z
    .boolean()
    .default(false)
    .describe('Whether titles Valence found are used even where the files name their chapters.'),
  looksOnline: z
    .boolean()
    .default(true)
    .describe('Whether audiobooks without chapter titles are looked up on Audible.'),
  listens: z
    .boolean()
    .default(false)
    .describe('Whether Whisper listens to the start of each chapter for its spoken title.'),
  splitsAtScenes: z
    .boolean()
    .default(false)
    .describe('Whether films and episodes without chapters are split where scenes change.'),
});

const CHAPTER_SETTINGS_DEFAULTS = ChapterSettingsSchema.parse({});

const ChapterSetupSchema = ChapterSettingsSchema.extend({
  canListen: z.boolean().describe('Whether the media service has Whisper to listen with.'),
});

type ChapterSettings = z.infer<typeof ChapterSettingsSchema>;

type ChapterSetup = z.infer<typeof ChapterSetupSchema>;

export type { ChapterSettings, ChapterSetup };

export { CHAPTER_SETTINGS_DEFAULTS, ChapterSettingsSchema, ChapterSetupSchema };
