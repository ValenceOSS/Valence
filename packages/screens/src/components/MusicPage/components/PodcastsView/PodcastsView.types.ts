import type { PodcastGenre } from '@ValenceContracts/schemas/PodcastGenre';

type PodcastsViewProps = {
  chart?: PodcastGenre | 'top' | null;
};

export type { PodcastsViewProps };
