import type {
  MyPodcasts,
  PodcastDetail,
  PodcastEpisode,
  PodcastProgress,
  PodcastShow,
} from '@ValenceContracts/schemas/Podcast';
import { PODCAST_GENRE_IDS } from '@ValenceContracts/schemas/PodcastGenre';
import type { PodcastGenre } from '@ValenceContracts/schemas/PodcastGenre';
import type { PodcastFeed } from '@ValenceServer/podcasts/readPodcastFeed';
import type { KeptProgress, PodcastStore } from '@ValenceServer/podcasts/PodcastStore';

type Podcasts = {
  search: (profileId: string, term: string) => Promise<PodcastShow[]>;
  top: (
    profileId: string,
    page: number,
    genre?: PodcastGenre,
  ) => Promise<{ shows: PodcastShow[]; hasMore: boolean }>;
  mine: (profileId: string) => Promise<MyPodcasts>;
  show: (profileId: string, key: string) => Promise<PodcastDetail | null>;
  follow: (profileId: string, key: string) => Promise<boolean>;
  unfollow: (profileId: string, key: string) => Promise<void>;
  keepProgress: (profileId: string, progress: PodcastProgress) => Promise<void>;
  audioUrlOf: (profileId: string, showKey: string, episodeKey: string) => Promise<string | null>;
};

type PodcastsOptions = {
  store: PodcastStore;
  search: (term: string) => Promise<PodcastShow[]>;
  chart: (genre: PodcastGenre | null) => Promise<PodcastShow[]>;
  lookup: (appleId: string) => Promise<PodcastShow | null>;
  feed: (feedUrl: string) => Promise<PodcastFeed | null>;
};

const APPLE = 'itunes:';

const NEWEST_EACH = 3;

const NEWEST = 20;

const CONTINUING = 20;

const FEEDS_READ = 20;

const TOP_PAGE = 30;

const CHARTS: readonly (PodcastGenre | null)[] = [null, ...PODCAST_GENRE_IDS];

/**
 * Podcasts for each profile: Apple's directory to search and its charts to browse — every kind
 * first, then genre by genre, so there is always more to scroll to, stopping at a chart that comes
 * back empty rather than asking Apple for every genre in turn while it is not answering, or one
 * genre's chart alone — the shows a
 * profile follows, each show's episodes read from its own feed, and how far the profile is through
 * each one — with the episodes it is partway through and the newest from the shows it follows
 * gathered for its front pages.
 *
 * @param options - Where follows and progress are kept, and how the directory and feeds are read.
 * @returns The podcasts.
 */
const createPodcasts = ({ store, search, chart, lookup, feed }: PodcastsOptions): Podcasts => {
  const followedKeys = async (profileId: string) =>
    new Set((await store.follows(profileId)).map((show) => show.key));

  const marked = async (profileId: string, shows: readonly PodcastShow[]) => {
    const followed = await followedKeys(profileId);

    return shows.map((show) => ({ ...show, isFollowed: followed.has(show.key) }));
  };

  const feedUrlOf = async (profileId: string, key: string): Promise<PodcastShow | null> => {
    const followed = (await store.follows(profileId)).find((show) => show.key === key);

    if (followed !== undefined) {
      return followed;
    }

    return key.startsWith(APPLE) ? lookup(key.slice(APPLE.length)) : null;
  };

  const episodesOf = (
    show: PodcastShow,
    read: PodcastFeed,
    progress: ReadonlyMap<string, KeptProgress>,
  ): PodcastEpisode[] =>
    read.episodes.map((episode) => {
      const kept = progress.get(episode.key);

      return {
        ...episode,
        showKey: show.key,
        showTitle: show.title,
        positionSeconds: kept?.positionSeconds ?? 0,
        isFinished: kept?.isFinished ?? false,
      };
    });

  const progressOf = async (profileId: string) =>
    new Map((await store.progress(profileId)).map((one) => [one.episodeKey, one]));

  return {
    search: async (profileId, term) => marked(profileId, await search(term)),

    top: async (profileId, page, genre) => {
      const wanted = (page + 1) * TOP_PAGE;

      if (genre !== undefined) {
        const charted = await chart(genre);

        return {
          shows: await marked(profileId, charted.slice(page * TOP_PAGE, wanted)),
          hasMore: charted.length > wanted,
        };
      }

      const seen = new Map<string, PodcastShow>();
      let read = 0;

      while (seen.size < wanted + 1 && read < CHARTS.length) {
        const charted = await chart(CHARTS[read] ?? null);

        if (charted.length === 0) {
          break;
        }

        for (const show of charted) {
          if (!seen.has(show.key)) {
            seen.set(show.key, show);
          }
        }

        read += 1;
      }

      const every = [...seen.values()];

      return {
        shows: await marked(profileId, every.slice(page * TOP_PAGE, wanted)),
        hasMore: every.length > wanted,
      };
    },

    mine: async (profileId) => {
      const [shows, kept] = await Promise.all([
        store.follows(profileId),
        store.progress(profileId),
      ]);
      const progress = new Map(kept.map((one) => [one.episodeKey, one]));
      const read = await Promise.all(
        shows.slice(0, FEEDS_READ).map(async (show) => {
          const found = show.feedUrl === null ? null : await feed(show.feedUrl);

          return found === null ? [] : episodesOf(show, found, progress);
        }),
      );
      const every = read.flat();
      const partway = new Map(
        kept
          .filter((one) => !one.isFinished && one.positionSeconds > 0)
          .map((one, at) => [one.episodeKey, at]),
      );

      return {
        shows,
        continuing: every
          .filter((episode) => partway.has(episode.key))
          .toSorted((one, other) => (partway.get(one.key) ?? 0) - (partway.get(other.key) ?? 0))
          .slice(0, CONTINUING),
        newest: read
          .flatMap((episodes) => episodes.filter((one) => !one.isFinished).slice(0, NEWEST_EACH))
          .toSorted((one, other) => (other.publishedAt ?? '').localeCompare(one.publishedAt ?? ''))
          .slice(0, NEWEST),
      };
    },

    show: async (profileId, key) => {
      const show = await feedUrlOf(profileId, key);

      if (show?.feedUrl === null || show === null) {
        return null;
      }

      const [read, progress, followed] = await Promise.all([
        feed(show.feedUrl),
        progressOf(profileId),
        followedKeys(profileId),
      ]);

      if (read === null) {
        return null;
      }

      const full = {
        ...show,
        title: show.title === '' ? read.title : show.title,
        author: show.author ?? read.author,
        artworkUrl: show.artworkUrl ?? read.artworkUrl,
        isFollowed: followed.has(key),
      };

      return {
        show: full,
        about: read.description,
        episodes: episodesOf(full, read, progress),
      };
    },

    follow: async (profileId, key) => {
      const show = await feedUrlOf(profileId, key);

      if (show === null || show.feedUrl === null) {
        return false;
      }

      await store.follow(profileId, { ...show, feedUrl: show.feedUrl });

      return true;
    },

    unfollow: (profileId, key) => store.unfollow(profileId, key),

    keepProgress: (profileId, progress) => store.keepProgress(profileId, progress),

    audioUrlOf: async (profileId, showKey, episodeKey) => {
      const show = await feedUrlOf(profileId, showKey);
      const read = show === null || show.feedUrl === null ? null : await feed(show.feedUrl);

      return read?.episodes.find((episode) => episode.key === episodeKey)?.audioUrl ?? null;
    },
  };
};

export type { Podcasts };

export { createPodcasts };
