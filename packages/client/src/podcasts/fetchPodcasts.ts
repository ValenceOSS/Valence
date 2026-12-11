import {
  MyPodcastsSchema,
  PodcastDetailSchema,
  PodcastShowsSchema,
} from '@ValenceContracts/schemas/Podcast';
import type { PodcastGenre } from '@ValenceContracts/schemas/PodcastGenre';
import { readFromServer } from '@ValenceClient/query/readFromServer';
import type {
  MyPodcasts,
  PodcastDetail,
  PodcastProgress,
  PodcastShow,
} from '@ValenceContracts/schemas/Podcast';

/**
 * Searches Apple's directory of podcasts.
 *
 * @param query - What was typed.
 * @returns The shows found.
 */
const searchPodcasts = async (query: string): Promise<PodcastShow[]> =>
  (
    await readFromServer(
      `/api/podcasts/search?${new URLSearchParams({ query }).toString()}`,
      PodcastShowsSchema,
    )
  ).shows;

/**
 * A page of the podcasts listened to most in this server's country, of every kind or of one.
 *
 * @param page - Which page, from 0.
 * @param genre - Apple's id for the kind, or null for every kind.
 * @returns The shows, and whether there are more.
 */
const fetchTopPodcasts = async (
  page: number,
  genre: PodcastGenre | null = null,
): Promise<{ shows: PodcastShow[]; hasMore: boolean }> => {
  const read = await readFromServer(
    `/api/podcasts/top?${new URLSearchParams({
      page: page.toString(),
      ...(genre === null ? {} : { genre }),
    }).toString()}`,
    PodcastShowsSchema,
  );

  return { shows: read.shows, hasMore: read.hasMore === true };
};

/**
 * The shows this profile follows, the episodes it is partway through and the newest.
 *
 * @returns The shows and episodes.
 */
const fetchMyPodcasts = (): Promise<MyPodcasts> =>
  readFromServer('/api/podcasts/mine', MyPodcastsSchema);

/**
 * A show and its episodes.
 *
 * @param key - The show.
 * @returns The show.
 */
const fetchPodcast = (key: string): Promise<PodcastDetail> =>
  readFromServer(`/api/podcasts/shows/${encodeURIComponent(key)}`, PodcastDetailSchema);

/**
 * Follows a show, or stops.
 *
 * @param key - The show.
 * @param isFollowed - Whether it is followed now.
 * @returns Whether it was saved.
 */
const followPodcast = async (key: string, isFollowed: boolean): Promise<boolean> => {
  const response = await fetch(`/api/podcasts/shows/${encodeURIComponent(key)}/follow`, {
    method: isFollowed ? 'PUT' : 'DELETE',
    credentials: 'same-origin',
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Keeps how far this profile is through an episode.
 *
 * @param progress - How far.
 */
const keepPodcastProgress = async (progress: PodcastProgress): Promise<void> => {
  await fetch('/api/podcasts/progress', {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(progress),
  }).catch(() => null);
};

export {
  fetchMyPodcasts,
  fetchPodcast,
  fetchTopPodcasts,
  followPodcast,
  keepPodcastProgress,
  searchPodcasts,
};
