import type { ReactNode } from 'react';

type MediaPlayerHeadingProps = {
  label: string;
  detail?: string | undefined;
  notice?: ReactNode | undefined;
  actions?: ReactNode | undefined;
  onClose?: (() => void) | undefined;
  closeLabel?: string | undefined;
  isHidden?: boolean | undefined;
  className?: string | undefined;
};

export type { MediaPlayerHeadingProps };
