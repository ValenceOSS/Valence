import type { Photo } from '@ValenceLabs/core/components/PhotoTile/PhotoTile.types';
import type { PhotoRow } from './PhotoGrid.types';

/** Lays photos into rows that fill the width exactly at about the target height, keeping every photo's shape, with a short last row left at the target height rather than stretched. */
const layoutRows = (
  photos: readonly Photo[],
  width: number,
  target: number,
  gap: number,
): PhotoRow[] => {
  const rows: PhotoRow[] = [];
  const close = (run: readonly Photo[], height: number) => {
    let left = 0;
    rows.push({
      height,
      tiles: run.map((photo) => {
        const tile = { photo, left, width: (photo.width / photo.height) * height };
        left += tile.width + gap;
        return tile;
      }),
    });
  };
  let run: Photo[] = [];
  let shape = 0;
  for (const photo of photos) {
    run.push(photo);
    shape += photo.width / photo.height;
    const height = (width - gap * (run.length - 1)) / shape;
    if (height <= target) {
      close(run, height);
      run = [];
      shape = 0;
    }
  }
  if (run.length > 0) close(run, Math.min(target, (width - gap * (run.length - 1)) / shape));
  return rows;
};

export { layoutRows };
