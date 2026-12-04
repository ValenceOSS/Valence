type SeriesNews = {
  seriesAsin: string;
  series: string;
  asin: string;
  title: string;
  author: string | null;
  releaseDate: string | null;
  change: 'added' | 'dated';
};

export type { SeriesNews };
