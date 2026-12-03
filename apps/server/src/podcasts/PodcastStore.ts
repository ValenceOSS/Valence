import type { PodcastProgress, PodcastShow } from '@ValenceContracts/schemas/Podcast';

type KeptProgress = PodcastProgress & { updatedAt: string };

type PodcastStore = {
  follows: (profileId: string) => Promise<PodcastShow[]>;
  follow: (profileId: string, show: PodcastShow & { feedUrl: string }) => Promise<void>;
  unfollow: (profileId: string, showKey: string) => Promise<void>;
  progress: (profileId: string) => Promise<KeptProgress[]>;
  keepProgress: (profileId: string, progress: PodcastProgress) => Promise<void>;
};

export type { KeptProgress, PodcastStore };
