import { describe, expect, it } from 'vitest';
import { saying } from '@ValenceI18n/saying';
import { hasRequestFailed } from './hasRequestFailed';
import type { RequestItem } from '@ValenceContracts/schemas/MediaRequest';

/**
 * An episode a request could not get, or that left the library.
 */
const anEpisode = (problem: RequestItem['problem']): RequestItem => ({
  id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  musicBrainzId: null,
  season: 1,
  episode: 1,
  title: 'An Episode',
  airDate: null,
  state: 'failed',
  problem,
  problemCode: null,
  releaseTitle: null,
  downloadId: null,
  filePath: null,
  score: null,
  downloadedBytes: null,
  downloadSeconds: null,
  isFollowed: true,
  lastSearchedAt: null,
  updatedAt: '2026-09-19T00:00:00.000Z',
});

describe('hasRequestFailed', () => {
  it('leaves out a request whose title only left the library', () => {
    const gone = anEpisode(saying('common.noLongerInTheLibrary'));

    expect(hasRequestFailed({ state: 'failed', items: [gone] })).toBe(false);
    expect(hasRequestFailed({ state: 'failed', items: [gone, anEpisode(null)] })).toBe(true);
    expect(hasRequestFailed({ state: 'failed', items: [] })).toBe(true);
    expect(hasRequestFailed({ state: 'wanted', items: [] })).toBe(false);
  });
});
