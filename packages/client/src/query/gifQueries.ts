import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { fetchGifCategories } from '@ValenceClient/gifs/fetchGifCategories';
import { searchGifs } from '@ValenceClient/gifs/searchGifs';

const GIFS = ['gifs'] as const;

const KEPT_MS = 10 * 60_000;

/**
 * Whether GIFs can be chosen here, and the categories to start from, kept a while since they
 * change slowly.
 *
 * @returns The query.
 */
const categories = () =>
  queryOptions({
    queryKey: [...GIFS, 'categories'],
    queryFn: () => fetchGifCategories(),
    staleTime: KEPT_MS,
    retry: false,
  });

/**
 * The GIFs matching some words, or trending for none, a page at a time.
 *
 * @param query - The words.
 * @returns The query.
 */
const search = (query: string) =>
  infiniteQueryOptions({
    queryKey: [...GIFS, 'search', query.trim()],
    queryFn: ({ pageParam }) => searchGifs(query, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, all) => (last.hasMore ? all.length + 1 : undefined),
    staleTime: KEPT_MS,
    retry: false,
  });

const gifQueries = { categories, search, key: GIFS };

export { gifQueries };
