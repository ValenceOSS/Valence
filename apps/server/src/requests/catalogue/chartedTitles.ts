import type { UnstoodTitle } from '@ValenceServer/requests/catalogue/UnstoodTitle';
import type { MusicCharts } from '@ValenceServer/requests/catalogue/MusicCharts';

/**
 * A chart's albums or artists as titles that can be asked for, under the ids the chart gave them,
 * before anything is known of where each stands with this server.
 *
 * @param charts - The charts.
 * @param kind - Whether the albums or the artists.
 * @returns The titles, in the chart's order.
 */
const chartedTitles = (charts: MusicCharts, kind: 'album' | 'artist'): UnstoodTitle[] =>
  kind === 'album'
    ? charts.albums.map((album) => ({
        kind: 'album' as const,
        id: album.id,
        title: album.title,
        subtitle: album.artist,
        year: null,
        overview: null,
        posterUrl: album.coverUrl,
      }))
    : charts.artists.map((artist) => ({
        kind: 'artist' as const,
        id: artist.id,
        title: artist.name,
        subtitle: null,
        year: null,
        overview: null,
        posterUrl: artist.pictureUrl,
      }));

export { chartedTitles };
