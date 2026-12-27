import type { ReactNode } from 'react';

type RailProps = {
  title: string;
  children: ReactNode;
  count?: number | undefined;
  about?: ReactNode | undefined;
  tag?: ReactNode | undefined;
  action?: ReactNode | undefined;
  href?: string | undefined;
  onOpen?: (() => void) | undefined;
  cards?: 'wide' | 'poster' | 'square' | 'person' | 'banner' | undefined;
  turns?: 'arrows' | 'dots' | undefined;
  look?: 'title' | 'section' | undefined;
  titleHidden?: boolean | undefined;
  turnLabels?: { group: string; back: string; forward: string } | undefined;
  className?: string | undefined;
};

export type { RailProps };
