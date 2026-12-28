import type { ReactNode } from 'react';

type PlayWithRestartProps = {
  children: ReactNode;
  onStartAgain?: () => void;
  onShuffle?: () => void;
  more?: (className: string) => ReactNode;
  size?: 'md' | 'lg' | 'pill';
};

export type { PlayWithRestartProps };
