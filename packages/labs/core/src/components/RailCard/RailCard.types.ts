import type { ReactNode } from 'react';

type RailCardProps = {
  children: ReactNode;
  picture: string;
  details: ReactNode;
  pictureActions?: ReactNode | undefined;
  grows?: boolean | undefined;
  className?: string | undefined;
};

export type { RailCardProps };
