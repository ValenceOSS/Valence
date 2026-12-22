import type { ReactNode } from 'react';

type ScreenRows = {
  count: number;
  keyOf: (at: number) => string;
  draw: (at: number) => ReactNode;
  apart?: number;
};

type ScreenAside = {
  drawn: ReactNode;
  wide: number;
  apart: number;
};

type ScreenProps = {
  children: ReactNode;
  head?: ReactNode;
  title?: string;
  behind?: ReactNode;
  foot?: ReactNode;
  corner?: ReactNode;
  isSeeThrough?: boolean;
  scrolls?: boolean;
  centres?: boolean;
  isNarrow?: boolean;
  holdsStillWhileItFits?: boolean;
  onBack?: () => void;
  goesBackDown?: boolean;
  risesBesideTheArrow?: boolean;
  onScrolled?: (isScrolled: boolean) => void;
  showing?: { name: string; at: number };
  onScrolledTo?: (y: number) => void;
  startsAt?: number;
  rows?: ScreenRows;
  afterRows?: ReactNode;
  aside?: ScreenAside;
};

export type { ScreenAside, ScreenProps, ScreenRows };
