import type { PodcastEpisode } from '@ValenceContracts/schemas/Podcast';

type PodcastEpisodeShelfProps = {
  heading: string;
  episodes: readonly PodcastEpisode[];
};

export type { PodcastEpisodeShelfProps };
