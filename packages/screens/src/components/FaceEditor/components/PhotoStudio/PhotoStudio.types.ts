import type { PhotoFilter, PhotoFrame } from '@ValenceContracts/schemas/ViewerProfile';

type PhotoStudioProps = {
  picture: string | null;
  filter: PhotoFilter;
  frame: PhotoFrame;
  onFrame: (frame: PhotoFrame) => void;
  onFilter: (filter: PhotoFilter) => void;
};

export type { PhotoStudioProps };
