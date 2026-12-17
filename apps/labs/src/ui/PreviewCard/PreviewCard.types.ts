import type { ReactNode } from 'react';

type PreviewCardProps = {
  children: ReactNode;
  detail: ReactNode;
  side?: 'top' | 'bottom' | 'inline-start' | 'inline-end';
  align?: 'start' | 'center' | 'end';
  list?: boolean;
  media?: boolean;
  defaultOpen?: boolean;
  delay?: number;
  block?: boolean;
  className?: string;
};

type PreviewCardStillProps = {
  src: string;
  alt?: string;
  children?: ReactNode;
};

type PreviewCardGroupProps = {
  children: ReactNode;
  side?: 'top' | 'bottom' | 'inline-start' | 'inline-end';
  align?: 'start' | 'center' | 'end';
  list?: boolean;
  delay?: number;
  block?: boolean;
  className?: string;
};

export type { PreviewCardGroupProps, PreviewCardProps, PreviewCardStillProps };
