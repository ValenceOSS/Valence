import { stationItem } from '@ValenceTv/music/stationItem';
import type { RadioStation } from '@ValenceContracts/schemas/RadioStation';

const STATION: RadioStation = {
  key: 'rb:1',
  name: 'Jazz FM',
  streamUrl: 'https://example.test/jazz',
  logoUrl: 'https://example.test/logo.png',
  defaultLogoUrl: null,
  iconScope: null,
  country: null,
  tags: ['jazz', 'smooth'],
  codec: null,
  bitrate: null,
  isFavourite: false,
  isOwn: false,
  playedAt: null,
};

describe('stationItem', () => {
  it('names a station by what it plays, and plays it when chosen', () => {
    const onPlay = jest.fn();
    const item = stationItem(STATION, onPlay);

    expect(item).toMatchObject({
      kind: 'station',
      id: 'rb:1',
      title: 'Jazz FM',
      detail: 'jazz',
      art: 'https://example.test/logo.png',
    });

    item.act?.();

    expect(onPlay).toHaveBeenCalledWith(STATION);
    expect(stationItem({ ...STATION, tags: [] }, onPlay).detail).toBe('');
  });
});
