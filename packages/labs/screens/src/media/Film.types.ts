type Film = {
  id: string;
  title: string;
  year: number;
  runtime: string;
  score: number;
  size: string;
  rating: string;
  quality: readonly string[];
  genres: readonly string[];
  synopsis: string;
  poster: string;
  backdrop: string;
  director: string;
  directorAbout?: string | undefined;
  href: string;
  watched?: number | undefined;
  position?: string | undefined;
  left?: string | undefined;
};

export type { Film };
