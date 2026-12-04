import { afterEach, describe, expect, it, vi } from 'vitest';
import { aServerAnswering } from '@ValenceClient/testing/aServerAnswering';
import { fetchMusicChart } from './fetchMusicChart';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchMusicChart', () => {
  it('reads a chart of albums or artists in a genre', async () => {
    const fetchMock = aServerAnswering({ titles: [], page: 1, hasMore: false });

    await expect(fetchMusicChart('album', 14)).resolves.toEqual({
      titles: [],
      page: 1,
      hasMore: false,
    });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      '/api/requests/catalogue/music-chart?kind=album&genre=14',
    );
  });
});
