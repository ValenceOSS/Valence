import { queryOptions } from '@tanstack/react-query';
import {
  fetchMyRadio,
  fetchRadioBrowse,
  fetchRadioNowPlaying,
  searchRadio,
} from '@ValenceClient/radio/fetchRadio';
import type { RadioSearch } from '@ValenceClient/radio/fetchRadio';

const RADIO = ['radio'] as const;

const NOW_PLAYING_EVERY_MS = 15_000;

const DIRECTORY_KEPT_MS = 30 * 60_000;

/**
 * The stations this profile keeps.
 *
 * @returns The query.
 */
const mine = () => queryOptions({ queryKey: [...RADIO, 'mine'], queryFn: fetchMyRadio });

/**
 * Stations from the open directory, kept a while since the directory changes slowly.
 *
 * @param search - What to look for.
 * @returns The query.
 */
const search = (search: RadioSearch) =>
  queryOptions({
    queryKey: [...RADIO, 'search', search],
    queryFn: () => searchRadio(search),
    staleTime: DIRECTORY_KEPT_MS,
  });

/**
 * The genres and countries radio can be browsed by.
 *
 * @returns The query.
 */
const browse = () =>
  queryOptions({
    queryKey: [...RADIO, 'browse'],
    queryFn: fetchRadioBrowse,
    staleTime: Infinity,
  });

/**
 * What a station is playing, asked again every little while as songs change.
 *
 * @param streamUrl - The station's address, or nothing where none is playing.
 * @returns The query.
 */
const nowPlaying = (streamUrl: string | null) =>
  queryOptions({
    queryKey: [...RADIO, 'now', streamUrl],
    queryFn: () => (streamUrl === null ? Promise.resolve(null) : fetchRadioNowPlaying(streamUrl)),
    enabled: streamUrl !== null,
    refetchInterval: NOW_PLAYING_EVERY_MS,
  });

const radioQueries = { key: RADIO, mine, search, browse, nowPlaying };

export { radioQueries };
