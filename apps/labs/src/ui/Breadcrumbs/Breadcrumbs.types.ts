import type { Glyph } from '../Glyph';

type Crumb = {
  value: string;
  label: string;
  href?: string;
  icon?: Glyph;
  activeIcon?: Glyph;
};

type BreadcrumbsProps = {
  label: string;
  crumbs: readonly Crumb[];
  onNavigate?: (value: string) => void;
  size?: 'xs' | 'sm';
  most?: number;
  moreLabel?: string;
  className?: string;
};

export type { BreadcrumbsProps, Crumb };
