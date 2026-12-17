import type { ComponentProps } from 'react';

type TextAreaProps = {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | undefined;
  shadow?: boolean | undefined;
  code?: boolean | undefined;
  rows?: number | undefined;
  grow?: boolean | undefined;
  most?: number | undefined;
  limit?: number | undefined;
  limitLabel?: ((count: number, limit: number) => string) | undefined;
  className?: string | undefined;
} & Omit<ComponentProps<'textarea'>, 'className' | 'rows' | 'maxLength'>;

export type { TextAreaProps };
