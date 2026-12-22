import type { EmptyStateAction } from '@ValenceLabs/core/components/EmptyState/EmptyState.types';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type SplashProblemProps = {
  title: string;
  detail: string;
  code?: string | undefined;
  icon?: Glyph | undefined;
  action?: EmptyStateAction | undefined;
  onTryAgain: () => void;
  tryingAgain?: boolean | undefined;
  tryAgainLabel?: string | undefined;
  tryAgainIcon?: Glyph | undefined;
};

export type { SplashProblemProps };
