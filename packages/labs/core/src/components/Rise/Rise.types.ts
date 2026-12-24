import type { ComponentProps, ReactNode } from 'react';

type RiseProps = {
  children: ReactNode;
  step?: number | undefined;
  className?: string | undefined;
} & Omit<ComponentProps<'div'>, 'children' | 'className' | 'style'>;

export type { RiseProps };
