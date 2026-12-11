import type { MissingSongToAsk } from '@ValenceScreens/components/RequestAlbumsDialog/components/MissingSongList/MissingSongList.types';

type RequestMissingSongsDialogProps = {
  playlistId: string;
  songs?: readonly MissingSongToAsk[];
  isOpen: boolean;
  onClose: () => void;
};

export type { RequestMissingSongsDialogProps };
