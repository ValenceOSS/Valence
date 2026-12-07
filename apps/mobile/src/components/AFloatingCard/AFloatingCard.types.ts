import type { ReactNode } from 'react';

type AFloatingCardProps = {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  onGone?: () => void;
  footer?: ReactNode;
  over?: ReactNode;
  children: ReactNode;
};

export type { AFloatingCardProps };
