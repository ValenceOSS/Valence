import { z } from 'zod';

const HISTORY_SUMMARY_RANGES = ['week', 'month', 'year', 'all'] as const;

const HistorySummaryRangeSchema = z.enum(HISTORY_SUMMARY_RANGES);

const WatchingSummarySchema = z.object({
  secondsWatched: z.number().nonnegative(),
  filmsFinished: z.number().int().nonnegative(),
  episodesFinished: z.number().int().nonnegative(),
  showsWatched: z.number().int().nonnegative(),
});

const MusicSummarySchema = z.object({
  secondsListened: z.number().nonnegative(),
  plays: z.number().int().nonnegative(),
});

const BooksSummarySchema = z.object({
  booksFinished: z.number().int().nonnegative(),
  booksStarted: z.number().int().nonnegative(),
  audiobooksFinished: z.number().int().nonnegative(),
  secondsListened: z.number().nonnegative(),
});

const HistorySummarySchema = z.object({
  watching: WatchingSummarySchema,
  music: MusicSummarySchema,
  books: BooksSummarySchema,
});

type HistorySummaryRange = z.infer<typeof HistorySummaryRangeSchema>;

type WatchingSummary = z.infer<typeof WatchingSummarySchema>;

type MusicSummary = z.infer<typeof MusicSummarySchema>;

type BooksSummary = z.infer<typeof BooksSummarySchema>;

type HistorySummary = z.infer<typeof HistorySummarySchema>;

export {
  HISTORY_SUMMARY_RANGES,
  HistorySummaryRangeSchema,
  WatchingSummarySchema,
  MusicSummarySchema,
  BooksSummarySchema,
  HistorySummarySchema,
};

export type { HistorySummaryRange, WatchingSummary, MusicSummary, BooksSummary, HistorySummary };
