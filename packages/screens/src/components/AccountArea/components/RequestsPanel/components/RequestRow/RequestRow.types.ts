import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import type { RequestProgress } from '@ValenceContracts/schemas/CatalogueTitle';

type RequestRowProps = {
  request: MediaRequest;
  progress: RequestProgress | null;
  libraryName: string | null;
  onOpen: (request: MediaRequest) => void;
  onCancel: ((request: MediaRequest) => void) | null;
};

export type { RequestRowProps };
