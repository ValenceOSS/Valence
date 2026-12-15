import type { ReactNode } from 'react';

type DialogSize = 'default' | 'stage' | 'drawer' | 'sheet';

type DialogProps = {
  label: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  size?: DialogSize;
  isInstant?: boolean;
  edge?: string | null;
  holdsOutsideClicks?: boolean;
  isPlain?: boolean;
  className?: string;
};

export type { DialogProps, DialogSize };
