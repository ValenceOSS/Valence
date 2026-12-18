import type { ReactNode } from 'react';

type CardLook = 'shell' | 'raised' | 'glass' | 'well' | 'plain';

type CardProps = {
  children?: ReactNode | undefined;
  look?: CardLook | undefined;
  title?: string | undefined;
  actions?: ReactNode | undefined;
  tabs?: ReactNode | undefined;
  padding?: 'none' | 'sm' | 'md' | 'lg' | undefined;
  compact?: boolean | undefined;
  highlighted?: boolean | undefined;
  onPress?: (() => void) | undefined;
  label?: string | undefined;
  className?: string | undefined;
};

export type { CardLook, CardProps };
