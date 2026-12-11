import { say } from '@ValenceI18n/say';
import type { PodcastGenre } from '@ValenceContracts/schemas/PodcastGenre';

const PODCAST_GENRES: readonly { id: PodcastGenre; label: string }[] = [
  { id: '1303', label: say('screens.radio.genres.comedy') },
  { id: '1489', label: say('screens.adminArea.announcementCard.news') },
  { id: '1488', label: say('screens.podcasts.genres.trueCrime') },
  { id: '1324', label: say('screens.podcasts.genres.societyAndCulture') },
  { id: '1487', label: say('common.history') },
  { id: '1545', label: say('screens.radio.genres.sport') },
  { id: '1321', label: say('screens.podcasts.genres.business') },
  { id: '1512', label: say('screens.podcasts.genres.healthAndFitness') },
  { id: '1309', label: say('screens.podcasts.genres.tvAndFilm') },
  { id: '1533', label: say('screens.podcasts.genres.science') },
  { id: '1301', label: say('screens.podcasts.genres.arts') },
  { id: '1304', label: say('screens.podcasts.genres.education') },
  { id: '1310', label: say('common.music') },
  { id: '1318', label: say('screens.podcasts.genres.technology') },
  { id: '1502', label: say('screens.podcasts.genres.leisure') },
  { id: '1483', label: say('screens.podcasts.genres.fiction') },
  { id: '1314', label: say('screens.podcasts.genres.religionAndSpirituality') },
  { id: '1305', label: say('screens.podcasts.genres.kidsAndFamily') },
  { id: '1511', label: say('screens.podcasts.genres.government') },
];

export { PODCAST_GENRES };
