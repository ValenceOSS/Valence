import { z } from 'zod';

const MUSIC_PLAYED_FROM_KINDS = ['album', 'artist', 'playlist', 'liked', 'mix'] as const;

const MusicPlayedFromSchema = z.object({
  kind: z.enum(MUSIC_PLAYED_FROM_KINDS),
  id: z.string().min(1).max(200).nullable(),
});

type MusicPlayedFrom = z.infer<typeof MusicPlayedFromSchema>;

type MusicPlayedFromKind = (typeof MUSIC_PLAYED_FROM_KINDS)[number];

export type { MusicPlayedFrom, MusicPlayedFromKind };

export { MUSIC_PLAYED_FROM_KINDS, MusicPlayedFromSchema };
