import { z } from 'zod';

const PODCAST_GENRE_IDS = [
  '1303',
  '1489',
  '1488',
  '1324',
  '1487',
  '1545',
  '1321',
  '1512',
  '1309',
  '1533',
  '1301',
  '1304',
  '1310',
  '1318',
  '1502',
  '1483',
  '1314',
  '1305',
  '1511',
] as const;

const PodcastGenreSchema = z.enum(PODCAST_GENRE_IDS);

type PodcastGenre = z.infer<typeof PodcastGenreSchema>;

export type { PodcastGenre };

export { PODCAST_GENRE_IDS, PodcastGenreSchema };
