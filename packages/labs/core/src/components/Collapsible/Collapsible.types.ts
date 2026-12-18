import type { ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type CollapsibleProps = {
  title: string;
  icon?: Glyph | undefined;
  aside?: ReactNode | undefined;
  children: ReactNode;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  className?: string | undefined;
};

type ReadMoreProps = {
  children: ReactNode;
  lines?: number | undefined;
  moreLabel?: string | undefined;
  lessLabel?: string | undefined;
  className?: string | undefined;
};

export type { CollapsibleProps, ReadMoreProps };
