import type { Moment } from '@ValenceClient/playback/onScreenAt';

type OnScreenStripProps = {
  now: Moment;
  onOpenPerson: (personId: number) => void;
  onOpenAlbum: (albumId: string) => void;
};

export type { OnScreenStripProps };
