import type { RadioStation } from '@ValenceContracts/schemas/RadioStation';
import type { MusicItem } from '@ValenceTv/music/MusicItem';

/**
 * A radio station as a tile on a shelf of what somebody listens to: its logo and what it plays,
 * playing live when chosen.
 *
 * @param station - The station.
 * @param onPlay - Told to play it.
 * @returns The tile's item.
 */
const stationItem = (
  station: RadioStation,
  onPlay: (station: RadioStation) => void,
): MusicItem => ({
  kind: 'station',
  id: station.key,
  title: station.name,
  detail: station.tags[0] ?? '',
  art: station.logoUrl,
  view: null,
  act: () => {
    onPlay(station);
  },
});

export { stationItem };
