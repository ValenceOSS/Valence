import type { ReactElement, ReactNode } from 'react';

type PopoverProps = {
  trigger: ReactElement;
  label: string;
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: 'top' | 'bottom' | 'inline-start' | 'inline-end';
  align?: 'start' | 'center' | 'end';
  offset?: number;
  className?: string;
};

export type { PopoverProps };
