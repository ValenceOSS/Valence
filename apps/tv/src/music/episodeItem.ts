import { describeEpisode } from '@ValenceClient/podcasts/describeEpisode';
import type { PodcastEpisode } from '@ValenceContracts/schemas/Podcast';
import type { MusicItem } from '@ValenceTv/music/MusicItem';

/**
 * A podcast episode as a tile on a shelf of what somebody listens to: its artwork, and its show and
 * how much is left, playing from where it was left when chosen.
 *
 * @param episode - The episode.
 * @param onPlay - Told to play it.
 * @returns The tile's item.
 */
const episodeItem = (
  episode: PodcastEpisode,
  onPlay: (episode: PodcastEpisode) => void,
): MusicItem => ({
  kind: 'episode',
  id: episode.key,
  title: episode.title,
  detail: describeEpisode(episode, true),
  art: episode.artworkUrl,
  view: null,
  act: () => {
    onPlay(episode);
  },
});

export { episodeItem };
