import { z } from 'zod';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import type { PodcastShow } from '@ValenceContracts/schemas/Podcast';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const MOST_FOUND = 30;

const CHARTED = 200;

const FoundSchema = z.object({
  results: z
    .array(
      z
        .object({
          collectionId: z.number().int(),
          collectionName: z.string(),
          artistName: z.string().optional(),
          artworkUrl600: z.string().optional(),
          feedUrl: z.string().optional(),
          primaryGenreName: z.string().optional(),
        })
        .nullable()
        .catch(null),
    )
    .catch([]),
});

const ChartSchema = z.object({
  feed: z.object({
    entry: z
      .array(
        z
          .object({
            id: z.object({ attributes: z.object({ 'im:id': z.string() }) }),
            'im:name': z.object({ label: z.string() }),
            'im:artist': z.object({ label: z.string() }).optional(),
            'im:image': z.array(z.object({ label: z.string() })).catch([]),
            category: z.object({ attributes: z.object({ label: z.string() }) }).optional(),
          })
          .nullable()
          .catch(null),
      )
      .catch([]),
  }),
});

/**
 * Reads shows out of an answer of Apple's directory of podcasts.
 *
 * @param answer - The answer.
 * @returns The shows, none of them followed yet.
 */
const showsOf = (answer: JsonValue | null): PodcastShow[] => {
  const read = FoundSchema.safeParse(answer);

  return read.success
    ? read.data.results.flatMap((one) =>
        one === null
          ? []
          : [
              {
                key: `itunes:${one.collectionId.toString()}`,
                title: one.collectionName,
                author: one.artistName ?? null,
                artworkUrl: one.artworkUrl600 ?? null,
                feedUrl: one.feedUrl ?? null,
                genre: one.primaryGenreName ?? null,
                isFollowed: false,
              },
            ],
      )
    : [];
};

/**
 * Searches Apple's directory of podcasts, which needs no key, for shows by name.
 *
 * @param web - The way out to the web.
 * @param term - What was typed.
 * @returns The shows found.
 */
const searchApplePodcasts = async (web: MusicWeb, term: string): Promise<PodcastShow[]> =>
  showsOf(
    await web.json(
      `https://itunes.apple.com/search?${new URLSearchParams({
        media: 'podcast',
        term,
        limit: MOST_FOUND.toString(),
      }).toString()}`,
    ),
  );

/**
 * Finds one show in Apple's directory by its id, for the address of its feed.
 *
 * @param web - The way out to the web.
 * @param appleId - The show's id in the directory.
 * @returns The show, or null where it is not there.
 */
const lookupApplePodcast = async (web: MusicWeb, appleId: string): Promise<PodcastShow | null> =>
  showsOf(await web.json(`https://itunes.apple.com/lookup?id=${encodeURIComponent(appleId)}`))[0] ??
  null;

/**
 * Reads the shows listened to most in a country now, from Apple's charts: of every kind, or of one
 * genre.
 *
 * @param web - The way out to the web.
 * @param country - The country, as two letters.
 * @param genre - Apple's id for the genre, or null for every kind.
 * @returns The shows, most listened to first, their feeds still to be looked up.
 */
const readApplePodcastChart = async (
  web: MusicWeb,
  country: string,
  genre: string | null,
): Promise<PodcastShow[]> => {
  const read = ChartSchema.safeParse(
    await web.json(
      `https://itunes.apple.com/${country.toLowerCase()}/rss/toppodcasts/limit=${CHARTED.toString()}${genre === null ? '' : `/genre=${genre}`}/json`,
    ),
  );

  return read.success
    ? read.data.feed.entry.flatMap((one) =>
        one === null
          ? []
          : [
              {
                key: `itunes:${one.id.attributes['im:id']}`,
                title: one['im:name'].label,
                author: one['im:artist']?.label ?? null,
                artworkUrl:
                  one['im:image'].at(-1)?.label.replace(/\d+x\d+bb/u, '600x600bb') ?? null,
                feedUrl: null,
                genre: one.category?.attributes.label ?? null,
                isFollowed: false,
              },
            ],
      )
    : [];
};

export { lookupApplePodcast, readApplePodcastChart, searchApplePodcasts };
