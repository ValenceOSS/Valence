import type { ReactNode } from 'react';

type RailProps = {
  title: string;
  children: ReactNode;
  count?: number;
  about?: ReactNode;
  tag?: ReactNode;
  action?: ReactNode;
  href?: string;
  cards?: 'wide' | 'poster' | 'person';
  turns?: 'arrows' | 'dots';
  look?: 'title' | 'section';
  titleHidden?: boolean;
  className?: string;
};

export type { RailProps };
