import type { MissingAlbum } from '@ValenceContracts/schemas/MissingAlbums';

type RequestAlbumsFailure = {
  said: string;
  isTryingAgain: boolean;
  onTryAgain: () => void;
};

type RequestAlbumsDialogProps = {
  title: string;
  detail: string;
  name: string;
  albums: readonly MissingAlbum[] | undefined;
  isMatching: boolean;
  failure: RequestAlbumsFailure | null;
  isOpen: boolean;
  onClose: () => void;
};

export type { RequestAlbumsDialogProps, RequestAlbumsFailure };
