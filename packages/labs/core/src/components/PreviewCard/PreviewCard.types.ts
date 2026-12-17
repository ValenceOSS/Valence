import type { ReactNode } from 'react';

type PreviewCardProps = {
  children: ReactNode;
  detail: ReactNode;
  side?: 'top' | 'bottom' | 'inline-start' | 'inline-end' | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
  list?: boolean | undefined;
  media?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  delay?: number | undefined;
  block?: boolean | undefined;
  className?: string | undefined;
};

type PreviewCardStillProps = {
  src: string;
  alt?: string | undefined;
  children?: ReactNode | undefined;
};

type PreviewCardGroupProps = {
  children: ReactNode;
  side?: 'top' | 'bottom' | 'inline-start' | 'inline-end' | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
  list?: boolean | undefined;
  delay?: number | undefined;
  block?: boolean | undefined;
  className?: string | undefined;
};

export type { PreviewCardGroupProps, PreviewCardProps, PreviewCardStillProps };
