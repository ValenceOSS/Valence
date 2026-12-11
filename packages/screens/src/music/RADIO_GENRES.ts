import { say } from '@ValenceI18n/say';

const RADIO_GENRES: readonly { tag: string; label: string }[] = [
  { tag: 'alternative', label: say('screens.music.chartGenres.alternative') },
  { tag: 'ambient', label: say('screens.radio.genres.ambient') },
  { tag: 'blues', label: say('screens.music.chartGenres.blues') },
  { tag: 'chillout', label: say('screens.radio.genres.chillOut') },
  { tag: 'christian', label: say('screens.radio.genres.christian') },
  // oxlint-disable-next-line valence/no-hard-coded-strings -- a directory tag searched for, not words anyone reads
  { tag: 'classic rock', label: say('screens.radio.genres.classicRock') },
  { tag: 'classical', label: say('screens.music.chartGenres.classical') },
  { tag: 'comedy', label: say('screens.radio.genres.comedy') },
  { tag: 'country', label: say('screens.adminArea.settingsPanel.country') },
  { tag: 'dance', label: say('screens.music.chartGenres.dance') },
  { tag: 'disco', label: say('screens.radio.genres.disco') },
  { tag: 'electronic', label: say('screens.music.chartGenres.electronic') },
  { tag: 'folk', label: say('screens.radio.genres.folk') },
  { tag: 'funk', label: say('screens.radio.genres.funk') },
  { tag: 'gospel', label: say('screens.radio.genres.gospel') },
  // oxlint-disable-next-line valence/no-hard-coded-strings -- a directory tag searched for, not words anyone reads
  { tag: 'hip hop', label: say('screens.music.chartGenres.hipHop') },
  { tag: 'house', label: say('screens.radio.genres.house') },
  { tag: 'indie', label: say('screens.radio.genres.indie') },
  { tag: 'jazz', label: say('screens.music.chartGenres.jazz') },
  { tag: 'kids', label: say('screens.music.chartGenres.kids') },
  { tag: 'latin', label: say('screens.music.chartGenres.latin') },
  { tag: 'lounge', label: say('screens.radio.genres.lounge') },
  { tag: 'metal', label: say('screens.music.chartGenres.metal') },
  { tag: 'news', label: say('screens.adminArea.announcementCard.news') },
  { tag: 'oldies', label: say('screens.radio.genres.oldies') },
  { tag: 'pop', label: say('screens.music.chartGenres.pop') },
  { tag: 'punk', label: say('screens.radio.genres.punk') },
  { tag: 'rnb', label: say('screens.music.chartGenres.rAndB') },
  { tag: 'reggae', label: say('screens.music.chartGenres.reggae') },
  { tag: 'rock', label: say('screens.music.chartGenres.rock') },
  { tag: 'soundtrack', label: say('screens.music.chartGenres.filmAndGame') },
  { tag: 'sports', label: say('screens.radio.genres.sport') },
  { tag: 'talk', label: say('screens.radio.genres.talk') },
  { tag: 'techno', label: say('screens.radio.genres.techno') },
  { tag: 'trance', label: say('screens.radio.genres.trance') },
  // oxlint-disable-next-line valence/no-hard-coded-strings -- a directory tag searched for, not words anyone reads
  { tag: 'world music', label: say('screens.radio.genres.worldMusic') },
  { tag: '60s', label: say('screens.radio.genres.sixties') },
  { tag: '70s', label: say('screens.radio.genres.seventies') },
  { tag: '80s', label: say('screens.radio.genres.eighties') },
  { tag: '90s', label: say('screens.radio.genres.nineties') },
];

export { RADIO_GENRES };
