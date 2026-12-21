import type { ReactNode } from 'react';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type AFaceInTheRow = {
  side: number;
  isCentred: boolean;
  bringIn: () => void;
};

type AFaceRowProps = {
  profiles: readonly ViewerProfile[];
  startAt: number;
  drawFace: (profile: ViewerProfile, place: AFaceInTheRow) => ReactNode;
  onCentred?: (profile: ViewerProfile) => void;
};

export type { AFaceInTheRow, AFaceRowProps };
