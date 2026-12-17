import type { ReactNode } from 'react';

type PaginationProps = {
  label: string;
  count: number;
  page: number;
  onPageChange: (page: number) => void;
  look?: 'dots' | 'arrows';
  names?: readonly string[];
  tone?: 'page' | 'overlay';
  progress?: number;
  summary?: ReactNode;
  previousLabel?: string;
  nextLabel?: string;
  className?: string;
};

export type { PaginationProps };
