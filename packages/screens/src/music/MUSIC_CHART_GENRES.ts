import { t } from '@ValenceI18n/t';

const MUSIC_CHART_GENRES: readonly { id: number; label: string }[] = [
  { id: 0, label: t('screens.bookLibrary.everyGenre') },
  { id: 14, label: t('screens.music.chartGenres.pop') },
  { id: 18, label: t('screens.music.chartGenres.hipHop') },
  { id: 21, label: t('screens.music.chartGenres.rock') },
  { id: 20, label: t('screens.music.chartGenres.alternative') },
  { id: 17, label: t('screens.music.chartGenres.dance') },
  { id: 7, label: t('screens.music.chartGenres.electronic') },
  { id: 15, label: t('screens.music.chartGenres.rAndB') },
  { id: 1153, label: t('screens.music.chartGenres.metal') },
  { id: 6, label: t('screens.music.chartGenres.countryMusic') },
  { id: 10, label: t('screens.music.chartGenres.folk') },
  { id: 11, label: t('screens.music.chartGenres.jazz') },
  { id: 2, label: t('screens.music.chartGenres.blues') },
  { id: 24, label: t('screens.music.chartGenres.reggae') },
  { id: 12, label: t('screens.music.chartGenres.latin') },
  { id: 5, label: t('screens.music.chartGenres.classical') },
  { id: 16, label: t('screens.music.chartGenres.filmAndGame') },
  { id: 4, label: t('screens.music.chartGenres.kids') },
];

export { MUSIC_CHART_GENRES };
