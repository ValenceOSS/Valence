import type { MusicRecentlyPlayedItem } from '@ValenceContracts/schemas/MusicRecentlyPlayed';

type RecentlyPlayedShelfProps = {
  heading: string;
  items: readonly MusicRecentlyPlayedItem[];
};

export type { RecentlyPlayedShelfProps };
