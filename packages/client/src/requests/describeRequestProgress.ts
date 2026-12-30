import { RELEASE_TYPE_NAMES } from '@ValenceClient/requests/RELEASE_TYPE_NAMES';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import { t } from '@ValenceI18n/t';

/**
 * How much of a series or an artist has arrived, counting only episodes that have aired and albums
 * that are out, who an album is by, and who a song is by and what it is from.
 *
 * @param request - The request.
 * @returns Such as `Every season · 8 of 10 episodes here · 2 downloading`, `Albums, Live · 3 of 12
 *   albums here`, `By Pink Floyd` or `By Björk, from Homogenic` — or null for a film.
 */
const describeRequestProgress = (request: MediaRequest): string | null => {
  if (request.kind === 'film') {
    return null;
  }

  if (request.kind === 'song') {
    const album = request.song?.album ?? null;

    return request.artistName === null
      ? null
      : album === null
        ? t('client.requests.describeRequestProgress.byArtistName', {
            artistName: request.artistName,
          })
        : t('client.requests.describeRequestProgress.byArtistNameFromAlbum', {
            artistName: request.artistName,
            album,
          });
  }

  if (request.kind === 'album') {
    return request.artistName === null
      ? null
      : t('client.requests.describeRequestProgress.byArtistName', {
          artistName: request.artistName,
        });
  }

  const out = request.items.filter((item) => item.state !== 'waiting');
  const here = out.filter((item) => item.state === 'available' || item.state === 'filed');
  const downloading = out.filter((item) => item.state === 'downloading').length;
  const asked =
    request.kind === 'artist'
      ? (request.releaseTypes ?? ['album']).map((type) => RELEASE_TYPE_NAMES[type].label).join(', ')
      : request.seasons === null
        ? t('common.everySeason')
        : t('client.requests.describeRequestProgress.seasonsValue', {
            value: request.seasons.join(', '),
            count: request.seasons.length,
          });

  return [
    asked,
    t(
      request.kind === 'artist'
        ? 'client.requests.describeRequestProgress.albumsHere'
        : 'client.requests.describeRequestProgress.episodesHere',
      { here: here.length.toString(), count: out.length },
    ),
    ...(downloading === 0 ? [] : [t('common.count.downloading', { count: downloading })]),
  ].join(' · ');
};

export { describeRequestProgress };
