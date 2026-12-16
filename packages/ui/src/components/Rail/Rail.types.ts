import type { ReactNode } from 'react';

type RailProps = {
  title: string;
  children: ReactNode;
  count?: number;
  about?: string | undefined;
  tag?: string | undefined;
  action?: ReactNode;
  onOpenTitle?: () => void;
  titleHref?: string;
  sizesCards?: boolean | undefined;
  cards?:
    | 'wide'
    | 'big'
    | 'portrait'
    | 'compact'
    | 'large'
    | 'poster'
    | 'library'
    | 'banner'
    | undefined;
  hasArrows?: boolean | undefined;
  turns?: 'arrows' | 'dots' | undefined;
  arrowSize?: 'sm' | 'lg' | undefined;
  isTitleHidden?: boolean | undefined;
  look?: 'title' | 'section' | undefined;
  className?: string;
};

export type { RailProps };
