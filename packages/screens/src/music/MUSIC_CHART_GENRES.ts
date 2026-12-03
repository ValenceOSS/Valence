import { say } from '@ValenceI18n/say';

const MUSIC_CHART_GENRES: readonly { id: number; label: string }[] = [
  { id: 0, label: say('screens.music.chartGenres.everyGenre') },
  { id: 14, label: say('screens.music.chartGenres.pop') },
  { id: 18, label: say('screens.music.chartGenres.hipHop') },
  { id: 21, label: say('screens.music.chartGenres.rock') },
  { id: 20, label: say('screens.music.chartGenres.alternative') },
  { id: 17, label: say('screens.music.chartGenres.dance') },
  { id: 7, label: say('screens.music.chartGenres.electronic') },
  { id: 15, label: say('screens.music.chartGenres.rAndB') },
  { id: 1153, label: say('screens.music.chartGenres.metal') },
  { id: 6, label: say('screens.music.chartGenres.country') },
  { id: 10, label: say('screens.music.chartGenres.folk') },
  { id: 11, label: say('screens.music.chartGenres.jazz') },
  { id: 2, label: say('screens.music.chartGenres.blues') },
  { id: 24, label: say('screens.music.chartGenres.reggae') },
  { id: 12, label: say('screens.music.chartGenres.latin') },
  { id: 5, label: say('screens.music.chartGenres.classical') },
  { id: 16, label: say('screens.music.chartGenres.filmAndGame') },
  { id: 4, label: say('screens.music.chartGenres.kids') },
];

export { MUSIC_CHART_GENRES };
