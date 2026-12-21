import type { ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type PanelCardActionProps = {
  children: ReactNode;
  icon: Glyph;
  onClick: () => void;
  isLoading?: boolean;
  isDisabled?: boolean;
};

export type { PanelCardActionProps };
