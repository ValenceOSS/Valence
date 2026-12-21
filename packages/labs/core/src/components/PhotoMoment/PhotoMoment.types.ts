import type { Photo } from '@ValenceLabs/core/components/PhotoTile/PhotoTile.types';
import type { PhotoGroup } from '@ValenceLabs/core/components/PhotoGrid/PhotoGrid.types';

type PhotoMomentProps = {
  group: PhotoGroup;
  columns: number;
  expanded?: boolean | undefined;
  onExpand?: ((expanded: boolean) => void) | undefined;
  selected?: ReadonlySet<string> | undefined;
  selecting?: boolean | undefined;
  onToggle?: ((id: string, range: boolean) => void) | undefined;
  onToggleAll?: ((ids: readonly string[], on: boolean) => void) | undefined;
  onOpen?: ((photo: Photo) => void) | undefined;
  onPaintStart?: ((id: string) => void) | undefined;
  onPaintOver?: ((id: string) => void) | undefined;
};

export type { PhotoMomentProps };
