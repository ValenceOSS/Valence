import type { ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type Crumb = {
  value: string;
  label: string;
  href?: string | undefined;
  icon?: Glyph | undefined;
  activeIcon?: Glyph | undefined;
};

type BreadcrumbsProps = {
  label: string;
  crumbs: readonly Crumb[];
  onNavigate?: ((value: string) => void) | undefined;
  size?: 'xs' | 'sm' | undefined;
  most?: number | undefined;
  moreLabel?: string | undefined;
  start?: ReactNode | undefined;
  className?: string | undefined;
};

export type { BreadcrumbsProps, Crumb };
