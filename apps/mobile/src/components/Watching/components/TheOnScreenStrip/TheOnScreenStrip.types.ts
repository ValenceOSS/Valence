import type { OnScreen } from '@ValenceContracts/schemas/OnScreen';

type TheOnScreenStripProps = {
  onScreen: OnScreen;
  at: number;
  onLookAtPerson: (personId: number) => void;
  onAlbum: (albumId: string) => void;
};

export type { TheOnScreenStripProps };
