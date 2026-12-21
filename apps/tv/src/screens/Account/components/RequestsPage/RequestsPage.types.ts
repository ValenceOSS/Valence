import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';

type RequestsPageProps = {
  onOpen: (request: MediaRequest) => void;
  onTop: () => void;
  onBelow: () => void;
  isReady: boolean;
};

export type { RequestsPageProps };
