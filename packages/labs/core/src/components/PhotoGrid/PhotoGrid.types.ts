import type { ReactNode } from 'react';
import type { Photo } from '@ValenceLabs/core/components/PhotoTile/PhotoTile.types';

type PhotoGroup = {
  id: string;
  title: string;
  place?: string | undefined;
  month: string;
  year: string;
  photos: readonly Photo[];
};

type PhotoGridProps = {
  groups: readonly PhotoGroup[];
  selected?: ReadonlySet<string> | undefined;
  onSelectedChange?: ((next: ReadonlySet<string>) => void) | undefined;
  onOpen?: ((photo: Photo) => void) | undefined;
  actions?: ReactNode | undefined;
  tile?: number | undefined;
  label?: string | undefined;
  className?: string | undefined;
};

export type { PhotoGridProps, PhotoGroup };
