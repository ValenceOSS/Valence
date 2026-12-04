import type { PodcastEpisode } from '@ValenceContracts/schemas/Podcast';

type AEpisodeRowProps = {
  episode: PodcastEpisode;
  namesShow: boolean;
  onPlay: (episode: PodcastEpisode) => void;
};

export type { AEpisodeRowProps };
