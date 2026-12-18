import type { ReactNode } from 'react';

type PaginationProps = {
  label: string;
  count: number;
  page: number;
  onPageChange: (page: number) => void;
  look?: 'dots' | 'arrows' | undefined;
  names?: readonly string[] | undefined;
  tone?: 'page' | 'overlay' | undefined;
  progress?: number | undefined;
  summary?: ReactNode | undefined;
  previousLabel?: string | undefined;
  nextLabel?: string | undefined;
  className?: string | undefined;
};

export type { PaginationProps };
