import type { ReactNode } from 'react';

type APinKeyProps = {
  label: string;
  onPress: () => void;
  onLongPress?: () => void;
  heldLabel?: string;
  tone: 'digit' | 'plain';
  side: number;
  isDisabled?: boolean;
  children: ReactNode;
};

export type { APinKeyProps };
