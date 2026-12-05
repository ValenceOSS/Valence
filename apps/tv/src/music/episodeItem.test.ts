import { episodeItem } from '@ValenceTv/music/episodeItem';
import type { PodcastEpisode } from '@ValenceContracts/schemas/Podcast';

const EPISODE: PodcastEpisode = {
  key: 'e1',
  showKey: 'itunes:1',
  showTitle: 'The Show',
  title: 'An Episode',
  publishedAt: null,
  durationSeconds: 3600,
  audioUrl: 'https://example.test/e1.mp3',
  artworkUrl: 'https://example.test/art.jpg',
  summary: null,
  positionSeconds: 0,
  isFinished: false,
};

describe('episodeItem', () => {
  it('names an episode, its show and its length, and plays it when chosen', () => {
    const onPlay = jest.fn();
    const item = episodeItem(EPISODE, onPlay);

    expect(item).toMatchObject({
      kind: 'episode',
      id: 'e1',
      title: 'An Episode',
      detail: 'The Show · 60 min',
      art: 'https://example.test/art.jpg',
      view: null,
    });

    item.act?.();

    expect(onPlay).toHaveBeenCalledWith(EPISODE);
  });
});
