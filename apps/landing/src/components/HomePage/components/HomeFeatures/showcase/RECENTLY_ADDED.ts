import { aShowcaseFilm } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/aShowcaseFilm';
import type { ShowcaseFilm } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/ShowcaseFilm';

const RECENTLY_ADDED: readonly ShowcaseFilm[] = [
  aShowcaseFilm(11, 'Arrival', 2016, { poster: '/x2FJsf1ElAgr63Y3PNPtJrcmpoe.jpg' }),
  aShowcaseFilm(12, 'Oppenheimer', 2023, { poster: '/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg' }),
  aShowcaseFilm(13, 'Parasite', 2019, { poster: '/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg' }),
  aShowcaseFilm(14, 'Inception', 2010, { poster: '/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg' }),
  aShowcaseFilm(15, 'The Dark Knight', 2008, { poster: '/qJ2tW6WMUDux911r6m7haRef0WH.jpg' }),
  aShowcaseFilm(16, 'Fight Club', 1999, { poster: '/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg' }),
];

export { RECENTLY_ADDED };
