import type { ReactNode } from 'react';
import type { RadioStation } from '@ValenceContracts/schemas/RadioStation';

type StationShelfProps = {
  heading: string;
  stations: readonly RadioStation[];
  layout?: 'rail' | 'grid';
  action?: ReactNode;
};

export type { StationShelfProps };
