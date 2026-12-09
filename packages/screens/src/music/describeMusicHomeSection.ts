import type { MusicHomeSection } from '@ValenceContracts/schemas/MusicPreferences';
import { say } from '@ValenceI18n/say';

const NAMES: Record<MusicHomeSection, () => { name: string; about: string }> = {
  quickPicks: () => ({
    name: say('screens.musicHome.section.quickPicks'),
    about: say('screens.musicHome.section.quickPicksAbout'),
  }),
  madeForYou: () => ({
    name: say('common.madeForYou'),
    about: say('screens.musicHome.section.madeForYouAbout'),
  }),
  releases: () => ({
    name: say('screens.musicHome.section.releases'),
    about: say('screens.musicHome.section.releasesAbout'),
  }),
  trendingArtists: () => ({
    name: say('screens.musicPage.musicChartView.trendingArtists'),
    about: say('screens.musicHome.section.trendingArtistsAbout'),
  }),
  popularAlbums: () => ({
    name: say('server.catalogue.discoverShelves.popularAlbums'),
    about: say('screens.musicHome.section.popularAlbumsAbout'),
  }),
  topMixes: () => ({
    name: say('screens.musicHome.section.topMixes'),
    about: say('screens.musicHome.section.topMixesAbout'),
  }),
  recents: () => ({
    name: say('screens.musicPage.musicHome.recents'),
    about: say('screens.musicHome.section.recentsAbout'),
  }),
  stations: () => ({
    name: say('screens.musicPage.musicHome.recommendedStations'),
    about: say('screens.musicHome.section.stationsAbout'),
  }),
  favouriteStations: () => ({
    name: say('screens.radio.yourFavourites'),
    about: say('screens.musicHome.section.favouriteStationsAbout'),
  }),
  recentStations: () => ({
    name: say('screens.radio.recentlyPlayedStations'),
    about: say('screens.musicHome.section.recentStationsAbout'),
  }),
  popularStations: () => ({
    name: say('screens.musicHome.section.popularStations'),
    about: say('screens.musicHome.section.popularStationsAbout'),
  }),
  yourPlaylists: () => ({
    name: say('common.yourPlaylists'),
    about: say('screens.musicHome.section.yourPlaylistsAbout'),
  }),
  editorsPlaylists: () => ({
    name: say('screens.musicHome.section.editorsPlaylists'),
    about: say('screens.musicHome.section.editorsPlaylistsAbout'),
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
