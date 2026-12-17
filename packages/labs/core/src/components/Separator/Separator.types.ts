import type { ReactNode } from 'react';

type SeparatorProps = {
  orientation?: 'horizontal' | 'vertical' | undefined;
  look?: 'line' | 'dashed' | 'fade' | undefined;
  inset?: 'none' | 'menu' | 'content' | undefined;
  label?: ReactNode | undefined;
  className?: string | undefined;
};

export type { SeparatorProps };
