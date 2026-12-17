import type { ReactNode } from 'react';

type RailProps = {
  title: string;
  children: ReactNode;
  count?: number | undefined;
  about?: ReactNode | undefined;
  tag?: ReactNode | undefined;
  action?: ReactNode | undefined;
  href?: string | undefined;
  cards?: 'wide' | 'poster' | 'person' | undefined;
  turns?: 'arrows' | 'dots' | undefined;
  look?: 'title' | 'section' | undefined;
  titleHidden?: boolean | undefined;
  className?: string | undefined;
};

export type { RailProps };
