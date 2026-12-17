import type { ReactNode } from 'react';
import type { Glyph } from '../Glyph';

type CollapsibleProps = {
  title: string;
  icon?: Glyph;
  aside?: ReactNode;
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

type ReadMoreProps = {
  children: ReactNode;
  lines?: number;
  moreLabel?: string;
  lessLabel?: string;
  className?: string;
};

export type { CollapsibleProps, ReadMoreProps };
