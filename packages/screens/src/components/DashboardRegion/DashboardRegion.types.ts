import type { ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type DashboardRegionProps = {
  title: string;
  action?: string;
  onAction?: () => void;
  actionIcon?: Glyph;
  isActionBusy?: boolean;
  actions?: ReactNode;
  isFlush?: boolean;
  fitsItsRow?: boolean;
  children: ReactNode;
  className?: string;
};

export type { DashboardRegionProps };
