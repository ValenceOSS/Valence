import type { ReactNode } from 'react';

type RailCardProps = {
  children: ReactNode;
  picture: string;
  details: ReactNode;
  pictureActions?: ReactNode;
  grows?: boolean;
  className?: string;
};

export type { RailCardProps };
