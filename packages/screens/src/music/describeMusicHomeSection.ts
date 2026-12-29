import type { MusicHomeSection } from '@ValenceContracts/schemas/MusicPreferences';
import { t } from '@ValenceI18n/t';

const NAMES: Record<MusicHomeSection, () => { name: string; about: string }> = {
  quickPicks: () => ({
    name: t('screens.musicHome.section.quickPicks'),
    about: t('screens.musicHome.section.quickPicksAbout'),
  }),
  madeForYou: () => ({
    name: t('common.madeForYou'),
    about: t('screens.musicHome.section.madeForYouAbout'),
  }),
  releases: () => ({
    name: t('screens.musicHome.section.releases'),
    about: t('screens.musicHome.section.releasesAbout'),
  }),
  trendingArtists: () => ({
    name: t('screens.musicPage.musicChartView.trendingArtists'),
    about: t('screens.musicHome.section.trendingArtistsAbout'),
  }),
  popularAlbums: () => ({
    name: t('server.catalogue.discoverShelves.popularAlbums'),
    about: t('screens.musicHome.section.popularAlbumsAbout'),
  }),
  topMixes: () => ({
    name: t('screens.musicHome.section.topMixes'),
    about: t('screens.musicHome.section.topMixesAbout'),
  }),
  recents: () => ({
    name: t('screens.musicPage.musicHome.recents'),
    about: t('screens.musicHome.section.recentsAbout'),
  }),
  stations: () => ({
    name: t('screens.musicPage.musicHome.recommendedStations'),
    about: t('screens.musicHome.section.stationsAbout'),
  }),
  favouriteStations: () => ({
    name: t('screens.radio.yourFavourites'),
    about: t('screens.musicHome.section.favouriteStationsAbout'),
  }),
  recentStations: () => ({
    name: t('screens.radio.recentlyPlayedStations'),
    about: t('screens.musicHome.section.recentStationsAbout'),
  }),
  popularStations: () => ({
    name: t('screens.musicHome.section.popularStations'),
    about: t('screens.musicHome.section.popularStationsAbout'),
  }),
  yourPlaylists: () => ({
    name: t('common.yourPlaylists'),
    about: t('screens.musicHome.section.yourPlaylistsAbout'),
  }),
  editorsPlaylists: () => ({
    name: t('screens.musicHome.section.editorsPlaylists'),
    about: t('screens.musicHome.section.editorsPlaylistsAbout'),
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
