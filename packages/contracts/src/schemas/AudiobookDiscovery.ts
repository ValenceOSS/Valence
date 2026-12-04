import { z } from 'zod';

const AUDIOBOOK_SHELF_KINDS = [
  'nextInSeries',
  'upcoming',
  'becauseYouFinished',
  'narrator',
  'author',
  'similarSeries',
  'trending',
] as const;

const DiscoveredAudiobookSchema = z.object({
  key: z.string(),
  title: z.string(),
  author: z.string().nullable(),
  narrators: z.array(z.string()),
  coverUrl: z.string().nullable(),
  releaseDate: z.string().nullable(),
  runtimeMinutes: z.number().int().nullable(),
  series: z
    .object({ key: z.string(), name: z.string(), position: z.string().nullable() })
    .nullable(),
  genres: z.array(z.string()),
  bookId: z.string().nullable(),
  openLibraryId: z.number().int().nullable(),
});

const AudiobookShelfSchema = z.object({
  kind: z.enum(AUDIOBOOK_SHELF_KINDS),
  about: z.string().nullable(),
  books: z.array(DiscoveredAudiobookSchema),
});

const AudiobookDiscoverySchema = z.object({ shelves: z.array(AudiobookShelfSchema) });

const AudiobookRequestKeySchema = z.object({ openLibraryId: z.number().int().nullable() });

type DiscoveredAudiobook = z.infer<typeof DiscoveredAudiobookSchema>;

type AudiobookShelf = z.infer<typeof AudiobookShelfSchema>;

type AudiobookShelfKind = AudiobookShelf['kind'];

type AudiobookDiscovery = z.infer<typeof AudiobookDiscoverySchema>;

export type { AudiobookDiscovery, AudiobookShelf, AudiobookShelfKind, DiscoveredAudiobook };

export {
  AUDIOBOOK_SHELF_KINDS,
  AudiobookDiscoverySchema,
  AudiobookRequestKeySchema,
  AudiobookShelfSchema,
  DiscoveredAudiobookSchema,
};
