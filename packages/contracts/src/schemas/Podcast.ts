import { z } from 'zod';

const PodcastShowSchema = z.object({
  key: z.string().min(1).max(255),
  title: z.string(),
  author: z.string().nullable(),
  artworkUrl: z.string().nullable(),
  feedUrl: z.string().nullable(),
  genre: z.string().nullable(),
  isFollowed: z.boolean(),
});

const PodcastEpisodeSchema = z.object({
  key: z.string(),
  showKey: z.string(),
  showTitle: z.string(),
  title: z.string(),
  publishedAt: z.string().nullable(),
  durationSeconds: z.number().int().nullable(),
  audioUrl: z.string(),
  artworkUrl: z.string().nullable(),
  summary: z.string().nullable(),
  positionSeconds: z.number().int(),
  isFinished: z.boolean(),
});

const PodcastShowsSchema = z.object({
  shows: z.array(PodcastShowSchema),
  hasMore: z.boolean().optional(),
});

const PodcastDetailSchema = z.object({
  show: PodcastShowSchema,
  about: z.string().nullable().default(null),
  episodes: z.array(PodcastEpisodeSchema),
});

const MyPodcastsSchema = z.object({
  shows: z.array(PodcastShowSchema),
  continuing: z.array(PodcastEpisodeSchema),
  newest: z.array(PodcastEpisodeSchema),
});

const PodcastProgressSchema = z.object({
  episodeKey: z.string().min(1).max(255),
  showKey: z.string().min(1).max(255),
  positionSeconds: z.number().int().min(0),
  durationSeconds: z.number().int().min(0),
  isFinished: z.boolean(),
});

type PodcastShow = z.infer<typeof PodcastShowSchema>;

type PodcastEpisode = z.infer<typeof PodcastEpisodeSchema>;

type PodcastDetail = z.infer<typeof PodcastDetailSchema>;

type MyPodcasts = z.infer<typeof MyPodcastsSchema>;

type PodcastProgress = z.infer<typeof PodcastProgressSchema>;

export type { MyPodcasts, PodcastDetail, PodcastEpisode, PodcastProgress, PodcastShow };

export {
  MyPodcastsSchema,
  PodcastDetailSchema,
  PodcastEpisodeSchema,
  PodcastProgressSchema,
  PodcastShowSchema,
  PodcastShowsSchema,
};
