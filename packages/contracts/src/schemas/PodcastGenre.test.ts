import { describe, expect, it } from 'vitest';
import { PODCAST_GENRE_IDS, PodcastGenreSchema } from './PodcastGenre';

describe('PodcastGenreSchema', () => {
  it('takes one of Apple’s podcast genres', () => {
    expect(PodcastGenreSchema.safeParse('1303').success).toBe(true);
  });

  it('keeps the categories in the order they are listened to, the most first', () => {
    expect(PODCAST_GENRE_IDS.slice(0, 3)).toEqual(['1303', '1489', '1488']);
  });

  it('refuses anything else', () => {
    expect(PodcastGenreSchema.safeParse('1').success).toBe(false);
    expect(PodcastGenreSchema.safeParse('comedy').success).toBe(false);
  });
});
