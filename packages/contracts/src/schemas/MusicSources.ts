import { z } from 'zod';

const MUSIC_SOURCE_KINDS = ['soulseek', 'torrent', 'usenet'] as const;

const MusicSourceKindSchema = z.enum(MUSIC_SOURCE_KINDS);

const MusicSourceOrderSchema = z
  .array(MusicSourceKindSchema)
  .length(MUSIC_SOURCE_KINDS.length)
  .refine((order) => new Set(order).size === order.length);

const MusicSourcesSchema = z.object({
  songs: MusicSourceOrderSchema,
  albums: MusicSourceOrderSchema.nullable(),
});

const MusicSourcesAnswerSchema = MusicSourcesSchema.extend({
  available: z.array(MusicSourceKindSchema).max(MUSIC_SOURCE_KINDS.length),
});

type MusicSourceKind = z.infer<typeof MusicSourceKindSchema>;

type MusicSourceOrder = z.infer<typeof MusicSourceOrderSchema>;

type MusicSources = z.infer<typeof MusicSourcesSchema>;

type MusicSourcesAnswer = z.infer<typeof MusicSourcesAnswerSchema>;

const MUSIC_SOURCES_DEFAULTS: MusicSources = {
  songs: ['soulseek', 'torrent', 'usenet'],
  albums: null,
};

export type { MusicSourceKind, MusicSourceOrder, MusicSources, MusicSourcesAnswer };

export {
  MUSIC_SOURCE_KINDS,
  MUSIC_SOURCES_DEFAULTS,
  MusicSourceKindSchema,
  MusicSourceOrderSchema,
  MusicSourcesAnswerSchema,
  MusicSourcesSchema,
};
