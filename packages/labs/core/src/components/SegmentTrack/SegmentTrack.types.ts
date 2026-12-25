import type { ReactNode } from 'react';

type SegmentTrackProps = {
  label: string;
  size?: 'sm' | 'md' | undefined;
  children: ReactNode;
  className?: string | undefined;
};

export type { SegmentTrackProps };
