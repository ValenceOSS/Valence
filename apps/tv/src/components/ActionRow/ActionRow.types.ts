import type { ReactNode } from 'react';
import type { KeylineIcon } from '@ValenceTv/components/Icon/Icon.types';

type ActionRowProps = {
  label: string;
  detail?: string;
  note?: string;
  icon?: KeylineIcon;
  face?: ReactNode;
  onPress: () => void;
  watchedFraction?: number;
  hasPreferredFocus?: boolean;
  isDisabled?: boolean;
};

export type { ActionRowProps };
