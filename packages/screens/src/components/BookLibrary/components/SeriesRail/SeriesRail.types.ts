import type { BookSeries } from '@ValenceClient/books/gatherSeries';

type SeriesRailProps = {
  series: readonly BookSeries[];
  isHeard?: boolean;
  className?: string;
  onOpen: (series: BookSeries) => void;
};

export type { SeriesRailProps };
