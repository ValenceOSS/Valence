import type { Photo } from '@ValenceLabs/core/components/PhotoTile/PhotoTile.types';

type LibraryPhoto = Photo & {
  taken: string;
  place: string;
  camera: string;
  settings: string;
};

export type { LibraryPhoto };
