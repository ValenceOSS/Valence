import type { Photo } from '@ValenceLabs/core/components/PhotoTile/PhotoTile.types';

type PhotoGroup = {
  id: string;
  title: string;
  month: string;
  year: string;
  photos: readonly Photo[];
};

type PlacedPhoto = { photo: Photo; left: number; width: number };

type PhotoRow = { height: number; tiles: readonly PlacedPhoto[] };

type PhotoGridEntry =
  | { kind: 'head'; group: PhotoGroup; size: number }
  | { kind: 'row'; group: PhotoGroup; row: PhotoRow; size: number };

type PhotoGridProps = {
  groups: readonly PhotoGroup[];
  selected?: ReadonlySet<string> | undefined;
  onSelectedChange?: ((next: ReadonlySet<string>) => void) | undefined;
  onOpen?: ((photo: Photo) => void) | undefined;
  rowHeight?: number | undefined;
  gap?: number | undefined;
  label?: string | undefined;
  className?: string | undefined;
};

export type { PhotoGridEntry, PhotoGridProps, PhotoGroup, PhotoRow, PlacedPhoto };
