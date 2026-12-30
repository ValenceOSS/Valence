import { t } from '@ValenceI18n/t';

const RADIO_GENRES: readonly { tag: string; label: string }[] = [
  { tag: 'alternative', label: t('screens.music.chartGenres.alternative') },
  { tag: 'ambient', label: t('screens.radio.genres.ambient') },
  { tag: 'blues', label: t('screens.music.chartGenres.blues') },
  { tag: 'chillout', label: t('screens.radio.genres.chillOut') },
  { tag: 'christian', label: t('screens.radio.genres.christian') },
  // oxlint-disable-next-line valence/no-hard-coded-strings -- a directory tag searched for, not words anyone reads
  { tag: 'classic rock', label: t('screens.radio.genres.classicRock') },
  { tag: 'classical', label: t('screens.music.chartGenres.classical') },
  { tag: 'comedy', label: t('screens.radio.genres.comedy') },
  { tag: 'country', label: t('screens.music.chartGenres.countryMusic') },
  { tag: 'dance', label: t('screens.music.chartGenres.dance') },
  { tag: 'disco', label: t('screens.radio.genres.disco') },
  { tag: 'electronic', label: t('screens.music.chartGenres.electronic') },
  { tag: 'folk', label: t('screens.radio.genres.folk') },
  { tag: 'funk', label: t('screens.radio.genres.funk') },
  { tag: 'gospel', label: t('screens.radio.genres.gospel') },
  // oxlint-disable-next-line valence/no-hard-coded-strings -- a directory tag searched for, not words anyone reads
  { tag: 'hip hop', label: t('screens.music.chartGenres.hipHop') },
  { tag: 'house', label: t('screens.radio.genres.house') },
  { tag: 'indie', label: t('screens.radio.genres.indie') },
  { tag: 'jazz', label: t('screens.music.chartGenres.jazz') },
  { tag: 'kids', label: t('screens.music.chartGenres.kids') },
  { tag: 'latin', label: t('screens.music.chartGenres.latin') },
  { tag: 'lounge', label: t('screens.radio.genres.lounge') },
  { tag: 'metal', label: t('screens.music.chartGenres.metal') },
  { tag: 'news', label: t('screens.adminArea.announcementCard.news') },
  { tag: 'oldies', label: t('screens.radio.genres.oldies') },
  { tag: 'pop', label: t('screens.music.chartGenres.pop') },
  { tag: 'punk', label: t('screens.radio.genres.punk') },
  { tag: 'rnb', label: t('screens.music.chartGenres.rAndB') },
  { tag: 'reggae', label: t('screens.music.chartGenres.reggae') },
  { tag: 'rock', label: t('screens.music.chartGenres.rock') },
  { tag: 'soundtrack', label: t('screens.music.chartGenres.filmAndGame') },
  { tag: 'sports', label: t('screens.radio.genres.sport') },
  { tag: 'talk', label: t('screens.radio.genres.talk') },
  { tag: 'techno', label: t('screens.radio.genres.techno') },
  { tag: 'trance', label: t('screens.radio.genres.trance') },
  // oxlint-disable-next-line valence/no-hard-coded-strings -- a directory tag searched for, not words anyone reads
  { tag: 'world music', label: t('screens.radio.genres.worldMusic') },
  { tag: '60s', label: t('screens.radio.genres.sixties') },
  { tag: '70s', label: t('screens.radio.genres.seventies') },
  { tag: '80s', label: t('screens.radio.genres.eighties') },
  { tag: '90s', label: t('screens.radio.genres.nineties') },
];

export { RADIO_GENRES };
