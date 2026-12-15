import type { ReactNode } from 'react';

type DownloadCardProps = {
  title: string;
  description: string;
  mark: ReactNode;
  tone?: 'back' | 'grey' | 'light';
  aside?: ReactNode;
  children: ReactNode;
};

export type { DownloadCardProps };
