import type { ReactNode } from 'react';

type FaceOnTimeline = {
  id: string;
  atSeconds: number;
};

type TimelineGroup = {
  key: string;
  x: number;
  ids: string[];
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
  filledSeconds: number;
  people: readonly TimelinePerson[];
  elapsed: string;
  total: string;
  status?: ReactNode | undefined;
  alsoHereLabel?: ((names: readonly string[]) => string) | undefined;
  groupLabel?: ((names: readonly string[]) => string) | undefined;
  className?: string | undefined;
};

export type { AvatarTimelineProps, FaceOnTimeline, TimelineGroup, TimelinePerson };
