type AudibleBook = {
  asin: string;
  title: string;
  authors: string[];
  narrators: string[];
  series: { asin: string; name: string; position: string | null } | null;
  releaseDate: string | null;
  runtimeMinutes: number | null;
  coverUrl: string | null;
  genres: string[];
};

export type { AudibleBook };
