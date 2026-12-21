import type { ReactNode } from 'react';

type FaceOnTimeline = {
  id: string;
  atSeconds: number;
};

type PlacedFace = {
  id: string;
  group: string;
  x: number;
  offset: number;
  lift: number;
  isFolded: boolean;
};

type FaceGroup = {
  key: string;
  x: number;
  reach: number;
  size: number;
  more: number;
  moreAt: number;
  folded: string[];
};

type TimelinePerson = {
  id: string;
  atSeconds: number;
  name: string;
  label: string;
  picture?: string | null | undefined;
  colour?: string | undefined;
};

type AvatarTimelineProps = {
  label: string;
  durationSeconds: number;
  inSyncSeconds?: number | undefined;
  filledSeconds: number;
  people: readonly TimelinePerson[];
  elapsed: string;
  total: string;
  status?: ReactNode | undefined;
  alsoHereLabel?: ((names: readonly string[]) => string) | undefined;
  className?: string | undefined;
};

export type { FaceGroup, FaceOnTimeline, PlacedFace, AvatarTimelineProps, TimelinePerson };
