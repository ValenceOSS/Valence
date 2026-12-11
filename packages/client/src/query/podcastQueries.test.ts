import { describe, expect, it } from 'vitest';
import { podcastQueries } from './podcastQueries';

describe('podcastQueries', () => {
  it('keys each question under the podcasts', () => {
    expect(podcastQueries.mine().queryKey).toEqual(['podcasts', 'mine']);
    expect(podcastQueries.search('news').queryKey).toEqual(['podcasts', 'search', 'news']);
    expect(podcastQueries.show('itunes:1').queryKey).toEqual(['podcasts', 'show', 'itunes:1']);
    expect(podcastQueries.top().queryKey).toEqual(['podcasts', 'top', 'every']);
    expect(podcastQueries.top('1303').queryKey).toEqual(['podcasts', 'top', '1303']);
  });

  it('searches only once something is typed', () => {
    expect(podcastQueries.search('  ').enabled).toBe(false);
    expect(podcastQueries.search('news').enabled).toBe(true);
  });

  it('reads the next page of the top podcasts only while there is more', () => {
    const next = podcastQueries.top().getNextPageParam;
    const page = { shows: [], hasMore: true };

    expect(next(page, [page, page], 1, [0, 1])).toBe(2);
    expect(next({ shows: [], hasMore: false }, [page], 0, [0])).toBeUndefined();
  });
});
