import type { ReactNode } from 'react';
import type { RadioStation } from '@ValenceContracts/schemas/RadioStation';

type StationShelfProps = {
  heading: string;
  about?: string | undefined;
  stations: readonly RadioStation[];
  layout?: 'rail' | 'grid';
  action?: ReactNode;
};

export type { StationShelfProps };
