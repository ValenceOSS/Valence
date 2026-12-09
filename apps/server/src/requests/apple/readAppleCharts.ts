/* oxlint-disable valence/no-hard-coded-strings -- the credit Apple's charts give a compilation, matched against what they send */
import { artistPictureUrl } from '@ValenceServer/requests/musicBrainz/artistPictureUrl';
import { leadArtistOf } from '@ValenceServer/requests/apple/leadArtistOf';
import { readAppleChart } from '@ValenceServer/requests/apple/readAppleChart';
import { APPLE_ID_PREFIX } from '@ValenceServer/requests/apple/APPLE_ID_PREFIX';
import type { MusicCharts } from '@ValenceServer/requests/catalogue/MusicCharts';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const MOST_ARTISTS = 50;

const LONGEST_ID = 64;

const COMPILATIONS = 'Various Artists';

const BIG_ARTWORK = '600x600bb';

/**
 * Reads what is played most in a country now, from Apple Music's public charts, which need no key:
 * the albums, leaving out compilations, and the artists of the songs played most, each pictured
 * through the server's own artist pictures, since the charts carry none. Of every genre, or of one.
 *
 * @param web - The way out to the web.
 * @param country - The country, as two letters.
 * @param genre - Apple's id for the genre, or 0 for every genre.
 * @returns The charted albums and artists, or none of either where Apple could not be asked.
 */
const readAppleCharts = async (
  web: MusicWeb,
  country: string,
  genre: number,
): Promise<MusicCharts> => {
  const place = country.toLowerCase();
  const [albums, songs] = await Promise.all([
    readAppleChart(web, place, genre, 'albums'),
    readAppleChart(web, place, genre, 'songs'),
  ]);
  const artists = [
    ...new Map(
      songs
        .filter((song) => song.artist !== COMPILATIONS)
        .map((song) => {
          const name = leadArtistOf(song.artist, song.artistSlug);

          return [
            song.artistId ?? name,
            {
              id:
                song.artistId === null || `${APPLE_ID_PREFIX}artist:${name}`.length <= LONGEST_ID
                  ? `${APPLE_ID_PREFIX}artist:${name}`
                  : `${APPLE_ID_PREFIX}artistid:${song.artistId}`,
              name,
              appleArtistId: song.artistId,
            },
          ] as const;
        }),
    ).values(),
  ].slice(0, MOST_ARTISTS);

  return {
    albums: albums
      .filter((album) => album.artist !== COMPILATIONS)
      .map((album) => ({
        id: `${APPLE_ID_PREFIX}${album.id}`,
        title: album.title,
        artist: album.artist,
        coverUrl: album.artworkUrl?.replace(/\d+x\d+bb/u, BIG_ARTWORK) ?? null,
      })),
    artists: artists.map(({ appleArtistId, ...artist }) => ({
      ...artist,
      pictureUrl: artistPictureUrl(artist.name, null, appleArtistId),
    })),
  };
};

export { readAppleCharts };
