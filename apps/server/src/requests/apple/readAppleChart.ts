import { z } from 'zod';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const MOST_CHARTED = 100;

const ChartSchema = z.object({
  feed: z.object({
    results: z
      .array(
        z
          .object({
            id: z.string(),
            name: z.string(),
            artistName: z.string(),
            artistId: z.string().optional(),
            artistUrl: z.string().optional(),
            artworkUrl100: z.string().nullable().catch(null),
          })
          .nullable()
          .catch(null),
      )
      .catch([]),
  }),
});

const LabelSchema = z.object({ label: z.string() });

const GenreFeedSchema = z.object({
  feed: z.object({
    entry: z
      .array(
        z
          .object({
            'im:name': LabelSchema,
            'im:artist': z.object({
              label: z.string(),
              attributes: z.object({ href: z.string() }).nullable().catch(null).optional(),
            }),
            'im:image': z.array(LabelSchema).catch([]),
            'im:collection': z.object({ 'im:name': LabelSchema }).nullable().catch(null),
            id: z.object({ attributes: z.object({ 'im:id': z.string() }) }),
          })
          .nullable()
          .catch(null),
      )
      .catch([]),
  }),
});

/**
 * Who an artist's page is for, from its address, as `…/artist/sam-fender/1213989970`: their id, and
 * their name as the address writes it.
 *
 * @param address - The address of the page, if there is one.
 * @returns The artist's id and the name in the address, or nothing of either.
 */
const artistOfPage = (
  address: string | null,
): { artistId: string | null; artistSlug: string | null } => {
  const found = address === null ? null : /\/artist\/([^/]+)\/(\d+)/u.exec(address);

  return { artistId: found?.[2] ?? null, artistSlug: found?.[1] ?? null };
};

type AppleChartEntry = {
  id: string;
  title: string;
  artist: string;
  artistId: string | null;
  artistSlug: string | null;
  album: string | null;
  artworkUrl: string | null;
};

/**
 * Reads one of Apple's charts of what is played most in a country: of every genre from its current
 * feed, or of one genre from its older one, which is the only one that can be kept to a genre and
 * the only one that names the album a song is on.
 *
 * @param web - The way out to the web.
 * @param country - The country, as two lower-case letters.
 * @param genre - Apple's id for the genre, or 0 for every genre.
 * @param kind - Whether albums or songs.
 * @returns What is charted, most played first.
 */
const readAppleChart = async (
  web: MusicWeb,
  country: string,
  genre: number,
  kind: 'albums' | 'songs',
): Promise<AppleChartEntry[]> => {
  if (genre === 0) {
    const read = ChartSchema.safeParse(
      await web.json(
        `https://rss.marketingtools.apple.com/api/v2/${country}/music/most-played/${MOST_CHARTED.toString()}/${kind}.json`,
      ),
    );

    return read.success
      ? read.data.feed.results.flatMap((one) =>
          one === null
            ? []
            : [
                {
                  id: one.id,
                  title: one.name,
                  artist: one.artistName,
                  ...artistOfPage(one.artistUrl ?? null),
                  album: null,
                  artworkUrl: one.artworkUrl100,
                },
              ],
        )
      : [];
  }

  const read = GenreFeedSchema.safeParse(
    await web.json(
      `https://itunes.apple.com/${country}/rss/top${kind}/limit=${MOST_CHARTED.toString()}/genre=${genre.toString()}/json`,
    ),
  );

  return read.success
    ? read.data.feed.entry.flatMap((one) =>
        one === null
          ? []
          : [
              {
                id: one.id.attributes['im:id'],
                title: one['im:name'].label,
                artist: one['im:artist'].label,
                ...artistOfPage(one['im:artist'].attributes?.href ?? null),
                album: one['im:collection']?.['im:name'].label ?? null,
                artworkUrl: one['im:image'].at(-1)?.label ?? null,
              },
            ],
      )
    : [];
};

export type { AppleChartEntry };

export { readAppleChart };
