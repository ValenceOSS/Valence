import type { Moment } from '@ValenceClient/playback/onScreenAt';

type OnScreenPanelProps = {
  now: Moment;
  onOpenPerson: (personId: number) => void;
  onOpenAlbum: (albumId: string) => void;
  onClose: () => void;
};

export type { OnScreenPanelProps };
