import type { BookSeries } from '@ValenceClient/books/gatherSeries';
import type { MediaGridSize } from '@ValenceScreens/components/MediaGrid/MediaGrid.types';

type SeriesGridProps = {
  series: readonly BookSeries[];
  label: string;
  size?: MediaGridSize;
  isHeard?: boolean;
  onOpen: (series: BookSeries) => void;
};

export type { SeriesGridProps };
