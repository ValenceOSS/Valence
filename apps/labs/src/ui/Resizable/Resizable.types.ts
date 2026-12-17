import type { ReactNode } from 'react';

type ResizableProps = {
  label: string;
  defaultWidth: number;
  minWidth: number;
  maxWidth: number;
  edge?: 'start' | 'end';
  disabled?: boolean;
  canFold?: boolean;
  children: ReactNode;
  className?: string;
  onWidthChange?: (width: number) => void;
};

type Spring = { stiffness: number; damping: number; mass?: number };

type SpringRun = { stop: () => void; done: Promise<boolean> };

export type { ResizableProps, Spring, SpringRun };
