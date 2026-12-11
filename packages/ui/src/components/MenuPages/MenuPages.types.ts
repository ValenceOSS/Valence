import type { ReactNode } from 'react';

type MenuPagesProps = {
  page: string;
  direction: 1 | -1;
  fitsWidth?: boolean;
  children: ReactNode;
  className?: string;
};

export type { MenuPagesProps };
