import type { ReactNode } from 'react';

type CardLook = 'shell' | 'raised' | 'glass' | 'well' | 'plain';

type CardProps = {
  children?: ReactNode;
  look?: CardLook;
  title?: string;
  actions?: ReactNode;
  tabs?: ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  compact?: boolean;
  highlighted?: boolean;
  onPress?: () => void;
  label?: string;
  className?: string;
};

export type { CardLook, CardProps };

type CardTone = 'accent' | 'success' | 'info' | 'warning' | 'attention' | 'error' | 'quiet';

type CardSparklineProps = {
  label: string;
  points: readonly number[];
  max?: number;
  tone?: CardTone;
  size?: 'sm' | 'lg';
  className?: string;
};

type CardStatProps = {
  value: ReactNode;
  detail?: ReactNode;
  trend?: readonly number[];
  trendLabel?: string;
  trendMax?: number;
  tone?: CardTone;
  className?: string;
};


export type { CardSparklineProps, CardStatProps, CardTone };
