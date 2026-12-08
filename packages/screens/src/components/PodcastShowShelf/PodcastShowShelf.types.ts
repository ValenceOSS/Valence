import type { ReactNode } from 'react';
import type { PodcastShow } from '@ValenceContracts/schemas/Podcast';

type PodcastShowShelfProps = {
  heading: string;
  about?: string | undefined;
  shows: readonly PodcastShow[];
  layout?: 'rail' | 'grid';
  action?: ReactNode;
};

export type { PodcastShowShelfProps };
