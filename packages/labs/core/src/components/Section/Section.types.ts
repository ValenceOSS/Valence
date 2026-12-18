import type { ReactNode } from 'react';

type SectionProps = {
  title: string;
  actions?: ReactNode | undefined;
  tabs?: ReactNode | undefined;
  children: ReactNode;
  size?: 'quiet' | 'shelf' | undefined;
  inset?: boolean | undefined;
  className?: string | undefined;
};

export type { SectionProps };
