import type { ReactNode } from 'react';

type ScrollAreaProps = {
  children: ReactNode;
  label?: string | undefined;
  direction?: 'vertical' | 'horizontal' | undefined;
  fade?: number | undefined;
  maxHeight?: number | string | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
  contentClassName?: string | undefined;
};

export type { ScrollAreaProps };
