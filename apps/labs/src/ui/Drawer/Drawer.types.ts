import type { ReactNode } from 'react';

type DrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  grabLabel?: string;
  className?: string;
};

export type { DrawerProps };
