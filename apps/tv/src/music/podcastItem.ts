import type { PodcastShow } from '@ValenceContracts/schemas/Podcast';
import type { MusicItem } from '@ValenceTv/music/MusicItem';

/**
 * A podcast as a tile on a shelf of what somebody listens to: its artwork and who makes it, opening
 * its page when chosen.
 *
 * @param show - The show.
 * @param onOpen - Told to open it.
 * @returns The tile's item.
 */
const podcastItem = (show: PodcastShow, onOpen: (showKey: string) => void): MusicItem => ({
  kind: 'podcast',
  id: show.key,
  title: show.title,
  detail: show.author ?? '',
  art: show.artworkUrl,
  view: null,
  act: () => {
    onOpen(show.key);
  },
});

export { podcastItem };
