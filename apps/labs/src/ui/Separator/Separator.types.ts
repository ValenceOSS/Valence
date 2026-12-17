import type { ReactNode } from 'react';

type SeparatorProps = {
  orientation?: 'horizontal' | 'vertical';
  look?: 'line' | 'dashed' | 'fade';
  inset?: 'none' | 'menu' | 'content';
  label?: ReactNode;
  className?: string;
};

export type { SeparatorProps };
