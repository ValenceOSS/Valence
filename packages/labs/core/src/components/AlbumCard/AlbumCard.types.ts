import type { ReactNode } from 'react';

type AlbumCardProps = {
  title: string;
  cover: string;
  detail?: ReactNode | undefined;
  onOpen?: (() => void) | undefined;
  className?: string | undefined;
};

export type { AlbumCardProps };
