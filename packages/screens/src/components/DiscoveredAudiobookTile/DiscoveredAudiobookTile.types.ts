import type { DiscoveredAudiobook } from '@ValenceContracts/schemas/AudiobookDiscovery';

type DiscoveredAudiobookTileProps = {
  book: DiscoveredAudiobook;
  today: string;
  onOpen: (bookId: string) => void;
};

export type { DiscoveredAudiobookTileProps };
