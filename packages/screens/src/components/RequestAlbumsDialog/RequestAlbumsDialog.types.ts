import type { MissingAlbum } from '@ValenceContracts/schemas/MissingAlbums';
import type { MissingSongToAsk } from './components/MissingSongList/MissingSongList.types';

type RequestAlbumsFailure = {
  said: string;
  isTryingAgain: boolean;
  onTryAgain: () => void;
};

type RequestAlbumsDialogProps = {
  title: string;
  detail: string;
  albums: readonly MissingAlbum[] | undefined;
  songs?: readonly MissingSongToAsk[];
  isMatching: boolean;
  failure: RequestAlbumsFailure | null;
  isOpen: boolean;
  onClose: () => void;
};

export type { RequestAlbumsDialogProps, RequestAlbumsFailure };
