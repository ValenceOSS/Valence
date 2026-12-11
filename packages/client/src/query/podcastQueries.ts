import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import {
  fetchMyPodcasts,
  fetchPodcast,
  fetchTopPodcasts,
  searchPodcasts,
} from '@ValenceClient/podcasts/fetchPodcasts';

import type { PodcastGenre } from '@ValenceContracts/schemas/PodcastGenre';

const PODCASTS = ['podcasts'] as const;

const DIRECTORY_KEPT_MS = 30 * 60_000;

/**
 * The shows this profile follows, and its episodes partway through and newest.
 *
 * @returns The query.
 */
const mine = () => queryOptions({ queryKey: [...PODCASTS, 'mine'], queryFn: fetchMyPodcasts });

/**
 * Podcasts in the directory by name.
 *
 * @param query - What was typed.
 * @returns The query.
 */
const search = (query: string) =>
  queryOptions({
    queryKey: [...PODCASTS, 'search', query],
    queryFn: () => searchPodcasts(query),
    enabled: query.trim() !== '',
    staleTime: DIRECTORY_KEPT_MS,
  });

/**
 * The podcasts listened to most in this server's country, a page at a time: of every kind, without
 * end, or of one kind.
 *
 * @param genre - Apple's id for the kind, or null for every kind.
 * @returns The query.
 */
const top = (genre: PodcastGenre | null = null) =>
  infiniteQueryOptions({
    queryKey: [...PODCASTS, 'top', genre ?? 'every'],
    queryFn: ({ pageParam }) => fetchTopPodcasts(pageParam, genre),
    initialPageParam: 0,
    getNextPageParam: (last, all) => (last.hasMore ? all.length : undefined),
    staleTime: DIRECTORY_KEPT_MS,
  });

/**
 * A show and its episodes.
 *
 * @param key - The show.
 * @returns The query.
 */
const show = (key: string) =>
  queryOptions({ queryKey: [...PODCASTS, 'show', key], queryFn: () => fetchPodcast(key) });

const podcastQueries = { key: PODCASTS, mine, search, top, show };

export { podcastQueries };
