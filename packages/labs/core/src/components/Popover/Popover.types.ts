import type { ReactElement, ReactNode } from 'react';

type PopoverProps = {
  trigger: ReactElement;
  label: string;
  title?: string | undefined;
  actions?: ReactNode | undefined;
  children: ReactNode;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  side?: 'top' | 'bottom' | 'inline-start' | 'inline-end' | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
  offset?: number | undefined;
  className?: string | undefined;
  padding?: 'none' | 'md' | undefined;
};

export type { PopoverProps };
