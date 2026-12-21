import type { ReactNode } from 'react';

type RailCardProps = {
  children: ReactNode;
  picture: string;
  details: ReactNode;
  pictureActions?: ReactNode | undefined;
  preview?: ReactNode | undefined;
  onPress?: (() => void) | undefined;
  pressLabel?: string | undefined;
  grows?: boolean | undefined;
  className?: string | undefined;
};

export type { RailCardProps };
