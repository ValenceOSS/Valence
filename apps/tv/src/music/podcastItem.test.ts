import { podcastItem } from '@ValenceTv/music/podcastItem';

const SHOW = {
  key: 'itunes:1',
  title: 'The Show',
  author: 'Somebody',
  artworkUrl: null,
  feedUrl: null,
  genre: null,
  isFollowed: false,
};

describe('podcastItem', () => {
  it('names a show and who makes it, and opens it when chosen', () => {
    const onOpen = jest.fn();
    const item = podcastItem(SHOW, onOpen);

    expect(item).toMatchObject({
      kind: 'podcast',
      id: 'itunes:1',
      title: 'The Show',
      detail: 'Somebody',
    });

    item.act?.();

    expect(onOpen).toHaveBeenCalledWith('itunes:1');
    expect(podcastItem({ ...SHOW, author: null }, onOpen).detail).toBe('');
  });
});
