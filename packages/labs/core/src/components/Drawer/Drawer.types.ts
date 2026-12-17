import type { ReactNode } from 'react';

type DrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  grabLabel?: string | undefined;
  className?: string | undefined;
};

export type { DrawerProps };
