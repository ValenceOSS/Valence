import type { AudiobookShelfKind } from '@ValenceContracts/schemas/AudiobookDiscovery';

type AudiobookDiscoverRowsProps = {
  kinds?: readonly AudiobookShelfKind[];
  onOpen: (bookId: string) => void;
};

export type { AudiobookDiscoverRowsProps };
