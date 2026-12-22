import type { ReactNode } from 'react';
import type { BadgeTone } from '@ValenceLabs/core/components/Badge/Badge.types';

type TimelineScale = 'weeks' | 'months';

type TimelineState = { label: string; tone: BadgeTone };

type TimelineRelease = {
  id: string;
  date: string;
  label: string;
};

type TimelineRow = {
  id: string;
  title: string;
  detail?: string | undefined;
  poster?: string | null | undefined;
  state?: TimelineState | undefined;
  releases: readonly TimelineRelease[];
};

type ReleaseTimelineProps = {
  label: string;
  rows: readonly TimelineRow[];
  from: string;
  until: string;
  today: string;
  onOpen: (rowId: string) => void;
  defaultScale?: TimelineScale | undefined;
  focus?: string | undefined;
  onPick?: ((date: string) => void) | undefined;
  todayLabel?: string | undefined;
  pickLabel?: string | undefined;
  scaleLabel?: string | undefined;
  weeksLabel?: string | undefined;
  monthsLabel?: string | undefined;
  locale?: string | undefined;
  corner?: ReactNode | undefined;
  className?: string | undefined;
};

type TimelineDot = {
  id: string;
  left: number;
  isOut: boolean;
};

type TimelineBarProps = {
  tone: BadgeTone;
  left: number;
  width: number;
  dots: readonly TimelineDot[];
  isOver: boolean;
  label: string;
  onPress: () => void;
};

type TimelineShowCellProps = {
  row: TimelineRow;
  onPress: () => void;
};

type DayParts = {
  weekday: string;
  number: string;
  month: string;
  whole: string;
  isWeekend: boolean;
  isMonday: boolean;
};

export type {
  DayParts,
  ReleaseTimelineProps,
  TimelineBarProps,
  TimelineDot,
  TimelineRelease,
  TimelineRow,
  TimelineScale,
  TimelineShowCellProps,
  TimelineState,
};
