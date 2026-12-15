import type { ReactNode } from 'react';

type MetricsSectionProps = {
  id: string;
  title: string;
  description?: string;
  ground?: 'back' | 'features';
  children: ReactNode;
};

export type { MetricsSectionProps };
