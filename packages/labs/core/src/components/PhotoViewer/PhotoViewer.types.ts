import type { ReactNode } from 'react';
import type { Photo } from '@ValenceLabs/core/components/PhotoTile/PhotoTile.types';

type Zoom = { scale: number; x: number; y: number };

type Size = { width: number; height: number };

type PhotoViewerProps = {
  photos: readonly Photo[];
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  details?: ((photo: Photo) => ReactNode) | undefined;
  actions?: ((photo: Photo) => ReactNode) | undefined;
  label?: string | undefined;
};

export type { PhotoViewerProps, Size, Zoom };
