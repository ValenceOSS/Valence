import type { ReactNode } from 'react';

type ResizableProps = {
  label: string;
  defaultWidth: number;
  minWidth: number;
  maxWidth: number;
  edge?: 'start' | 'end' | undefined;
  disabled?: boolean | undefined;
  canFold?: boolean | undefined;
  children: ReactNode;
  className?: string | undefined;
  onWidthChange?: ((width: number) => void) | undefined;
};

type Spring = { stiffness: number; damping: number; mass?: number | undefined };

type SpringRun = { stop: () => void; done: Promise<boolean> };

export type { ResizableProps, Spring, SpringRun };
