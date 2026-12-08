import type { PodcastEpisode } from '@ValenceContracts/schemas/Podcast';

type PodcastEpisodeShelfProps = {
  heading: string;
  about?: string | undefined;
  episodes: readonly PodcastEpisode[];
};

export type { PodcastEpisodeShelfProps };
