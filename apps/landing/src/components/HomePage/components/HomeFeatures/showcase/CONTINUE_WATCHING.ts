import { aShowcaseFilm } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/aShowcaseFilm';
import type { ShowcaseFilm } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/ShowcaseFilm';

const CONTINUE_WATCHING: readonly ShowcaseFilm[] = [
  aShowcaseFilm(1, 'Dune: Part Two', 2024, {
    poster: '/6izwz7rsy95ARzTR3poZ8H6c5pp.jpg',
    backdrop: '/24Ov8wnusgnzXwjV1eDm0Lzo5da.jpg',
    watchedFraction: 0.42,
  }),
  aShowcaseFilm(2, 'Blade Runner 2049', 2017, {
    poster: '/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg',
    backdrop: '/ilRyazdMJwN05exqhwK4tMKBYZs.jpg',
    watchedFraction: 0.71,
  }),
  aShowcaseFilm(3, 'Interstellar', 2014, {
    poster: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    backdrop: '/xJHokMbljvjADYdit5fK5VQsXEG.jpg',
    watchedFraction: 0.18,
  }),
];

export { CONTINUE_WATCHING };
