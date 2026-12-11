import type { MissingSongToAsk } from '@ValenceClient/requests/MissingSongToAsk';

type RequestMissingSongsDialogProps = {
  playlistId: string;
  songs?: readonly MissingSongToAsk[];
  isOpen: boolean;
  onClose: () => void;
};

export type { RequestMissingSongsDialogProps };
