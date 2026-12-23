import type { Moment } from '@ValenceClient/playback/onScreenAt';

type OnScreenMenuProps = {
  now: Moment;
  onOpenPerson: (personId: number) => void;
  onOpenAlbum: (albumId: string) => void;
  onOpenChange?: (isOpen: boolean) => void;
  isDisabled?: boolean;
};

export type { OnScreenMenuProps };
