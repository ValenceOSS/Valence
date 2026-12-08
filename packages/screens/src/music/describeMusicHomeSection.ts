import type { MusicHomeSection } from '@ValenceContracts/schemas/MusicPreferences';
import { say } from '@ValenceI18n/say';

const NAMES: Record<MusicHomeSection, () => { name: string; about: string }> = {
  quickPicks: () => ({
    name: say('screens.musicHome.section.quickPicks'),
    about: say('screens.musicHome.section.quickPicksAbout'),
  }),
  continueListening: () => ({
    name: say('screens.musicHome.section.continueListening'),
    about: say('screens.musicHome.section.continueListeningAbout'),
  }),
  nextAudiobooks: () => ({
    name: say('screens.musicHome.section.nextAudiobooks'),
    about: say('screens.musicHome.section.nextAudiobooksAbout'),
  }),
  continuePodcasts: () => ({
    name: say('screens.musicHome.section.continuePodcasts'),
    about: say('screens.musicHome.section.continuePodcastsAbout'),
  }),
  madeForYou: () => ({
    name: say('screens.musicHome.section.madeForYou'),
    about: say('screens.musicHome.section.madeForYouAbout'),
  }),
  releases: () => ({
    name: say('screens.musicHome.section.releases'),
    about: say('screens.musicHome.section.releasesAbout'),
  }),
  trendingArtists: () => ({
    name: say('screens.musicHome.section.trendingArtists'),
    about: say('screens.musicHome.section.trendingArtistsAbout'),
  }),
  popularAlbums: () => ({
    name: say('screens.musicHome.section.popularAlbums'),
    about: say('screens.musicHome.section.popularAlbumsAbout'),
  }),
  topMixes: () => ({
    name: say('screens.musicHome.section.topMixes'),
    about: say('screens.musicHome.section.topMixesAbout'),
  }),
  recents: () => ({
    name: say('screens.musicHome.section.recents'),
    about: say('screens.musicHome.section.recentsAbout'),
  }),
  stations: () => ({
    name: say('screens.musicHome.section.stations'),
    about: say('screens.musicHome.section.stationsAbout'),
  }),
  newEpisodes: () => ({
    name: say('screens.musicHome.section.newEpisodes'),
    about: say('screens.musicHome.section.newEpisodesAbout'),
  }),
  podcastShows: () => ({
    name: say('screens.musicHome.section.podcastShows'),
    about: say('screens.musicHome.section.podcastShowsAbout'),
  }),
  favouriteStations: () => ({
    name: say('screens.musicHome.section.favouriteStations'),
    about: say('screens.musicHome.section.favouriteStationsAbout'),
  }),
  recentStations: () => ({
    name: say('screens.musicHome.section.recentStations'),
    about: say('screens.musicHome.section.recentStationsAbout'),
  }),
  popularStations: () => ({
    name: say('screens.musicHome.section.popularStations'),
    about: say('screens.musicHome.section.popularStationsAbout'),
  }),
  audiobooksForYou: () => ({
    name: say('screens.musicHome.section.audiobooksForYou'),
    about: say('screens.musicHome.section.audiobooksForYouAbout'),
  }),
  yourPlaylists: () => ({
    name: say('screens.musicHome.section.yourPlaylists'),
    about: say('screens.musicHome.section.yourPlaylistsAbout'),
  }),
};

/**
 * What a section of the music home is called where it is customised, and the line under its heading
 * saying what it holds and where it comes from.
 *
 * @param section - The section.
 * @returns Its name and its line.
 */
const describeMusicHomeSection = (section: MusicHomeSection): { name: string; about: string } =>
  NAMES[section]();

export { describeMusicHomeSection };
