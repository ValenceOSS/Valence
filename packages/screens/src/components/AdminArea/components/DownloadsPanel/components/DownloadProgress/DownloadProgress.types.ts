import type { ReactNode } from 'react';
import type { ProgressTone } from '@ValenceUI/ProgressBar.types';

type DownloadProgressProps = {
  title: string;
  label?: string;
  progress: number;
  tone?: ProgressTone;
  isMeasuring?: boolean;
  hasBar?: boolean;
  children?: ReactNode;
};

export type { DownloadProgressProps };
