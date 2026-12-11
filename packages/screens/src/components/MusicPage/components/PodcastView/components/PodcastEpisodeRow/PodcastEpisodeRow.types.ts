import type { PodcastEpisode } from '@ValenceContracts/schemas/Podcast';

type PodcastEpisodeRowProps = {
  episode: PodcastEpisode;
  showArtworkUrl: string | null;
  isCurrent: boolean;
  isPlaying: boolean;
  onPlay: () => void;
};

export type { PodcastEpisodeRowProps };
