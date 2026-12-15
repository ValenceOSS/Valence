import type { ReactNode } from 'react';

type BrandSectionProps = {
  id?: string;
  title: string;
  text: string;
  tone?: 'back' | 'grey' | 'light';
  actions?: ReactNode;
  children: ReactNode;
};

export type { BrandSectionProps };
