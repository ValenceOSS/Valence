import type { ReactNode } from 'react';

type ScrollAreaProps = {
  children: ReactNode;
  label?: string;
  direction?: 'vertical' | 'horizontal';
  fade?: number;
  maxHeight?: number | string;
  disabled?: boolean;
  className?: string;
  contentClassName?: string;
};

export type { ScrollAreaProps };
