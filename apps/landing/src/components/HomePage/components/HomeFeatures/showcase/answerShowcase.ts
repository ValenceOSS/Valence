import { PERMISSIONS } from '@ValenceContracts/schemas/Permission';
import { SHOWCASE_FILMS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_FILMS';
import { showcaseDetailOf } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/showcaseDetailOf';
import { SHOWCASE_ALBUMS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_ALBUMS';
import { SHOWCASE_ARTISTS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_ARTISTS';
import { SHOWCASE_MIXES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_MIXES';
import { SHOWCASE_MUSIC_LIBRARY } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_MUSIC_LIBRARY';
import { SHOWCASE_BOOKS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_BOOKS';
import { SHOWCASE_BOOK_LIBRARY } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_BOOK_LIBRARY';
import { SHOWCASE_READINGS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_READINGS';
import { showcaseGuideOf } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/showcaseGuideOf';
import { SHOWCASE_DISCOVERY } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_DISCOVERY';
import { showcaseCatalogueTitleOf } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/showcaseCatalogueTitleOf';
import { SHOWCASE_REQUESTS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_REQUESTS';
import { SHOWCASE_OVERVIEW } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_OVERVIEW';
import { showcaseMonitorAt } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/showcaseMonitorAt';
import { showcaseLogsAt } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/showcaseLogsAt';
import { showcaseHistogramAt } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/showcaseHistogramAt';
import { showcaseResourceHistoryAt } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/showcaseResourceHistoryAt';
import { SHOWCASE_LIBRARY } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_LIBRARY';

const EMPTY_HEALTH = { total: 0, items: [] };

/**
 * What the landing's still server says when the app's own screens ask it something.
 *
 * @param path - The address asked for, without its query.
 * @param query - What the address asks for besides.
 * @returns The answer, or nothing where the still server has none.
 */
const answerShowcase = (path: string, query: URLSearchParams): object | null => {
  switch (path) {
    case '/api/libraries':
      return [SHOWCASE_LIBRARY, SHOWCASE_MUSIC_LIBRARY, SHOWCASE_BOOK_LIBRARY];
    case '/api/library-items': {
      const items =
        query.get('home') === 'yes'
          ? SHOWCASE_FILMS.filter((film) => film.hasBackdrop)
          : SHOWCASE_FILMS;

      return { items, total: items.length };
    }
    case '/api/profiles':
      return { profiles: [], chosenProfileId: null };
    case '/api/progress':
      return { progress: [] };
    case '/api/favourites':
      return { favourites: [] };
    case '/api/ratings':
      return { ratings: [] };
    case '/api/music/albums':
      return { albums: SHOWCASE_ALBUMS };
    case '/api/music/artists':
      return { artists: SHOWCASE_ARTISTS };
    case '/api/music/mixes':
      return { mixes: SHOWCASE_MIXES };
    case '/api/music/recently-played':
      return { items: SHOWCASE_ALBUMS.slice(0, 8).map((album) => ({ kind: 'album', album })) };
    case '/api/music/liked':
      return { tracks: [] };
    case '/api/playlists':
      return { playlists: [] };
    case '/api/books':
    case `/api/libraries/${SHOWCASE_BOOK_LIBRARY.id}/books`:
      return { books: SHOWCASE_BOOKS };
    case '/api/reading':
      return { readings: SHOWCASE_READINGS };
    case '/api/book-standings':
      return { standings: [] };
    case '/api/live/guide':
      return showcaseGuideOf(
        Date.parse(query.get('from') ?? '') || Date.now(),
        Date.parse(query.get('until') ?? '') || Date.now() + 4 * 60 * 60 * 1000,
      );
    case '/api/requests/discover':
      return SHOWCASE_DISCOVERY;
    case '/api/admin/overview':
      return SHOWCASE_OVERVIEW;
    case '/api/admin/monitor':
      return showcaseMonitorAt(Date.now());
    case '/api/admin/monitor/history':
      return showcaseResourceHistoryAt(Date.now());
    case '/api/admin/logs':
      return showcaseLogsAt(Date.now());
    case '/api/admin/logs/histogram':
      return showcaseHistogramAt(Date.now());
    case '/api/admin/logs/facets':
      return { sources: [], jobKinds: [] };
    case '/api/health':
      return { version: '1.10.0' };
    case '/api/admin/updates':
      return {
        current: '1.10.0',
        latest: '1.10.0',
        isNewer: false,
        publishedAt: null,
        notes: null,
        url: null,
        checkedAt: null,
        isEnabled: true,
        problem: null,
      };
    case '/api/admin/library-health':
      return {
        checkedAt: '2026-12-14T09:00:00.000Z',
        unmatched: EMPTY_HEALTH,
        noArtwork: EMPTY_HEALTH,
        duplicate: EMPTY_HEALTH,
        unreadable: EMPTY_HEALTH,
      };
    case '/api/admin/jobs/history':
      return { records: [], total: 0 };
    case '/api/admin/sessions':
      return [];
    case '/api/admin/jobs/definitions':
      return { definitions: [] };
    case '/api/admin/jobs/schedules':
      return { schedules: [] };
    case '/api/requests/media':
      return SHOWCASE_REQUESTS;
    case '/api/about':
      return { features: [], showsCalendar: true };
    case '/api/requests/availability':
      return { isEnabled: true, songs: true };
    case '/api/coming-up':
      return { shows: [] };
    case '/api/account/permissions':
      return { permissions: PERMISSIONS, newerPermissions: [], isAdministrator: true };
    default: {
      const media = /^\/api\/media\/([^/]+)$/u.exec(path)?.[1];
      const catalogued = /^\/api\/requests\/catalogue\/title\/film\/([^/]+)$/u.exec(path)?.[1];

      if (catalogued !== undefined) {
        return showcaseCatalogueTitleOf(catalogued);
      }

      return media === undefined ? null : showcaseDetailOf(media);
    }
  }
};

export { answerShowcase };
