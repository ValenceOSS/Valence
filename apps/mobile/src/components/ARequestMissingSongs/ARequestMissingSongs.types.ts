import type { MissingSongToAsk } from '@ValenceClient/requests/MissingSongToAsk';

type ARequestMissingSongsProps = {
  playlistId: string;
  songs?: readonly MissingSongToAsk[];
  maySongs?: boolean;
  isOpen: boolean;
  onClose: () => void;
  onRequested: () => void;
};

export type { ARequestMissingSongsProps };
