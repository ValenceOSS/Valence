import { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { aServerAnswering } from '@ValenceClient/testing/aServerAnswering';
import { radioQueries } from './radioQueries';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('radioQueries', () => {
  it('keys each question under the radio', () => {
    expect(radioQueries.mine().queryKey).toEqual(['radio', 'mine']);
    expect(radioQueries.browse().queryKey).toEqual(['radio', 'browse']);
    expect(radioQueries.search({ tag: 'jazz' }).queryKey).toEqual([
      'radio',
      'search',
      { tag: 'jazz' },
    ]);
    expect(radioQueries.nowPlaying('u').queryKey).toEqual(['radio', 'now', 'u']);
  });

  it('asks what a station is playing only of a station, and answers nothing of none', async () => {
    const fetchMock = aServerAnswering({ title: 'Song' });
    const cache = new QueryClient();

    expect(radioQueries.nowPlaying(null).enabled).toBe(false);
    await expect(cache.fetchQuery(radioQueries.nowPlaying(null))).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();

    expect(radioQueries.nowPlaying('https://example.test/s').enabled).toBe(true);
    await expect(cache.fetchQuery(radioQueries.nowPlaying('https://example.test/s'))).resolves.toBe(
      'Song',
    );
  });
});
