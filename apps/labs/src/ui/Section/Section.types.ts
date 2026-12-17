import type { ReactNode } from 'react';

type SectionProps = {
  title: string;
  actions?: ReactNode;
  tabs?: ReactNode;
  children: ReactNode;
  size?: 'quiet' | 'shelf';
  inset?: boolean;
  className?: string;
};

export type { SectionProps };
