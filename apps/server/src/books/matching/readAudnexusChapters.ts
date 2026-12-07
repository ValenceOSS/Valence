/* oxlint-disable valence/no-hard-coded-strings -- Audnexus's own region codes and Audible's host names, read by machines rather than by people */
import { z } from 'zod';
import { audnexusRegionOf } from './audnexusRegionOf';
import type { AudibleMarket } from '@ValenceServer/books/discover/audibleMarketOf';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';
import type { MatchedChapter } from './MatchedChapter';

const ChaptersSchema = z.object({
  isAccurate: z.boolean().catch(false),
  runtimeLengthMs: z.number().nonnegative().nullish(),
  chapters: z
    .array(
      z.object({
        title: z.string(),
        startOffsetMs: z.number().nonnegative(),
        lengthMs: z.number().nonnegative(),
      }),
    )
    .catch([]),
});

/**
 * The chapters of an Audible recording, each with its title and where it starts and ends across the
 * whole book, as Audnexus keeps them from Audible's own: what a matched audiobook can take its chapter
 * names from. Nothing where Audnexus has none, or says what it has is not accurate.
 *
 * @param web - The way out to the web.
 * @param asin - The recording's Audible id.
 * @param market - The Audible store it was found in, whose chapter times Audnexus is asked for.
 * @returns The chapters and how long the recording lasts, or nothing.
 */
const readAudnexusChapters = async (
  web: MusicWeb,
  asin: string,
  market: AudibleMarket,
): Promise<{ chapters: MatchedChapter[]; runtimeSeconds: number | null } | null> => {
  const read = ChaptersSchema.safeParse(
    await web.json(
      `https://api.audnex.us/books/${encodeURIComponent(asin)}/chapters?${new URLSearchParams({
        region: audnexusRegionOf(market),
      }).toString()}`,
    ),
  );

  if (!read.success || !read.data.isAccurate || read.data.chapters.length === 0) {
    return null;
  }

  return {
    chapters: read.data.chapters.map((chapter) => ({
      title: chapter.title,
      startSeconds: chapter.startOffsetMs / 1000,
      endSeconds: (chapter.startOffsetMs + chapter.lengthMs) / 1000,
    })),
    runtimeSeconds:
      read.data.runtimeLengthMs === null || read.data.runtimeLengthMs === undefined
        ? null
        : read.data.runtimeLengthMs / 1000,
  };
};

export { readAudnexusChapters };
