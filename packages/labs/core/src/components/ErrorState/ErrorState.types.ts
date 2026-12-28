import type { EmptyStateAction } from '@ValenceLabs/core/components/EmptyState/EmptyState.types';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type ErrorStateProps = {
  title: string;
  detail?: string | undefined;
  code?: string | undefined;
  action?: EmptyStateAction | undefined;
  onTryAgain?: (() => void) | undefined;
  tryingAgain?: boolean | undefined;
  tryAgainLabel?: string | undefined;
  tryAgainIcon?: Glyph | undefined;
  quiet?: boolean | undefined;
  icon?: Glyph | undefined;
  size?: 'compact' | 'section' | 'page' | undefined;
  className?: string | undefined;
};

export type { ErrorStateProps };
