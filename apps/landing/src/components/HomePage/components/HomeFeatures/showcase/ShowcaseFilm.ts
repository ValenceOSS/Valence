import type { MediaSummary } from '@ValenceContracts/schemas/Library';

type ShowcaseFilm = {
  media: MediaSummary;
  poster: string;
  backdrop?: string;
  watchedFraction?: number;
};

export type { ShowcaseFilm };
