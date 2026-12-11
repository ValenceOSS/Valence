import type { MusicRecentlyPlayedItem } from '@ValenceContracts/schemas/MusicRecentlyPlayed';

type RecentlyPlayedArtworkProps = {
  item: MusicRecentlyPlayedItem;
  isTile?: boolean;
  className?: string;
};

export type { RecentlyPlayedArtworkProps };
