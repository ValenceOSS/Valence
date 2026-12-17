import type { ComponentProps } from 'react';

type TextAreaProps = {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shadow?: boolean;
  code?: boolean;
  rows?: number;
  grow?: boolean;
  most?: number;
  limit?: number;
  limitLabel?: (count: number, limit: number) => string;
  className?: string;
} & Omit<ComponentProps<'textarea'>, 'className' | 'rows' | 'maxLength'>;

export type { TextAreaProps };
