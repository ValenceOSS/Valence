import { readFromServer } from '@ValenceClient/query/readFromServer';
import {
  LyricsSchema,
  MusicAlbumDetailSchema,
  MusicAlbumListSchema,
  MusicArtistDetailSchema,
  MusicArtistListSchema,
  MusicTrackListSchema,
} from '@ValenceContracts/schemas/Music';
import { MusicSearchReadSchema } from '@ValenceContracts/schemas/MusicSearch';
import { RequestFailed } from '@ValenceClient/query/RequestFailed';
import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import { ArtistStorySchema } from '@ValenceContracts/schemas/ArtistStory';
import type { ArtistStory } from '@ValenceContracts/schemas/ArtistStory';
import type {
  AudioQuality,
  Lyrics,
  MusicAlbum,
  MusicAlbumDetail,
  MusicArtist,
  MusicArtistDetail,
  MusicTrack,
} from '@ValenceContracts/schemas/Music';
import type { MusicSearchResult } from '@ValenceContracts/schemas/MusicSearch';
import { inGroupsOf } from '@ValenceCore/functions/inGroupsOf';
import type { ARTWORK_WIDTHS } from '@ValenceContracts/constants/ARTWORK_WIDTHS';
import { MOST_IDS_IN_AN_ADDRESS } from '@ValenceClient/query/MOST_IDS_IN_AN_ADDRESS';

type AlbumOrder = 'recent' | 'title' | 'year' | 'played';

type ArtistOrder = 'title' | 'recent';

const PICKS_FROM = 1000;

/**
 * Reads the albums in every music library this profile can see.
 *
 * @param order - Newest first, by title, by year, or only those this profile has played, latest
 *   first.
 * @param limit - How many at most, where more than the server's usual are wanted.
 * @param offset - How many to skip, for a later page.
 * @param onlyCompilations - Whether only compilations are wanted, the albums of many artists.
 * @returns The albums.
 */
const fetchAlbums = async (
  order: AlbumOrder = 'recent',
  limit?: number,
  offset?: number,
  onlyCompilations = false,
): Promise<MusicAlbum[]> => {
  const query = new URLSearchParams({ order });

  if (onlyCompilations) {
    query.set('compilations', 'true');
  }

  if (limit !== undefined) {
    query.set('limit', limit.toString());
  }

  if (offset !== undefined) {
    query.set('offset', offset.toString());
  }

  return (await readFromServer(`/api/music/albums?${query.toString()}`, MusicAlbumListSchema))
    .albums;
};

/**
 * Reads the artists with an album this profile can see, or only the ones it follows.
 *
 * @param onlyFavourites - Whether to read only followed artists.
 * @param limit - How many at most, where more than the server's usual are wanted.
 * @param offset - How many to skip, for a later page.
 * @param order - Alphabetically, or those whose music was added latest first.
 * @returns The artists, in that order.
 */
const fetchArtists = async (
  onlyFavourites = false,
  limit?: number,
  offset?: number,
  order: ArtistOrder = 'title',
): Promise<MusicArtist[]> => {
  const query = new URLSearchParams();

  if (order !== 'title') {
    query.set('order', order);
  }

  if (onlyFavourites) {
    query.set('favourites', 'true');
  }

  if (limit !== undefined) {
    query.set('limit', limit.toString());
  }

  if (offset !== undefined) {
    query.set('offset', offset.toString());
  }

  const asked = query.toString();

  return (
    await readFromServer(
      `/api/music/artists${asked === '' ? '' : `?${asked}`}`,
      MusicArtistListSchema,
    )
  ).artists;
};

/**
 * Reads an album and its tracks in order.
 *
 * @param albumId - The album.
 * @returns The album.
 */
const fetchAlbum = (albumId: string): Promise<MusicAlbumDetail> =>
  readFromServer(`/api/music/albums/${albumId}`, MusicAlbumDetailSchema);

/**
 * Reads an artist: their albums, what they appear on, and their best-loved songs.
 *
 * @param artistId - The artist.
 * @returns The artist.
 */
const fetchArtist = (artistId: string): Promise<MusicArtistDetail> =>
  readFromServer(`/api/music/artists/${artistId}`, MusicArtistDetailSchema);

/**
 * Reads tracks by id, in the order asked for, leaving out any this profile may not hear. A long
 * list is asked for a group at a time, since every id goes in the address and a server, or a proxy
 * in front of it, refuses an address past a few kilobytes.
 *
 * @param ids - The tracks.
 * @returns The tracks.
 */
const fetchTracks = async (ids: readonly string[]): Promise<MusicTrack[]> => {
  const groups = await Promise.all(
    inGroupsOf(ids, MOST_IDS_IN_AN_ADDRESS).map(
      async (group) =>
        (await readFromServer(`/api/music/tracks?ids=${group.join(',')}`, MusicTrackListSchema))
          .tracks,
    ),
  );

  return groups.flat();
};

/**
 * Reads the songs this profile has liked, newest first.
 *
 * @returns The songs.
 */
const fetchLiked = async (): Promise<MusicTrack[]> =>
  (await readFromServer('/api/music/liked', MusicTrackListSchema)).tracks;

/**
 * Searches songs, albums, artists and playlists.
 *
 * @param query - What was typed.
 * @returns What matched.
 */
const searchMusic = (query: string): Promise<MusicSearchResult> =>
  readFromServer(`/api/music/search?q=${encodeURIComponent(query)}`, MusicSearchReadSchema);

/**
 * Reads a track's lyrics, or nothing where it has none.
 *
 * @param trackId - The track.
 * @returns The lyrics, or nothing.
 */
const fetchLyrics = async (trackId: string): Promise<Lyrics | null> => {
  try {
    return await readFromServer(`/api/music/tracks/${trackId}/lyrics`, LyricsSchema);
  } catch (failure) {
    if (failure instanceof RequestFailed && failure.status === 404) {
      return null;
    }

    throw failure;
  }
};

/**
 * Follows or stops following an artist.
 *
 * @param artistId - The artist.
 * @param isFollowed - Whether to follow them.
 * @returns Whether the server took the change.
 */
const setArtistFollowed = async (artistId: string, isFollowed: boolean): Promise<boolean> => {
  const response = await fetch(`/api/music/artists/${artistId}/favourite`, {
    method: isFollowed ? 'PUT' : 'DELETE',
    credentials: 'same-origin',
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Asks for songs from the library to mix into a queue for smart shuffle: ones that share its
 * artists or genres, or that this profile likes or follows, with some chance in the choosing.
 *
 * @param ids - The songs in the queue, which are never picked.
 * @returns The songs, best first, or none where the server could not be asked.
 */
const fetchPicks = async (ids: readonly string[]): Promise<MusicTrack[]> => {
  if (ids.length === 0) {
    return [];
  }

  const response = await fetch('/api/music/picks', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ trackIds: ids.slice(0, PICKS_FROM) }),
  }).catch(() => null);

  if (response === null || !response.ok) {
    return [];
  }

  const parsed = MusicTrackListSchema.safeParse(JsonValueSchema.parse(await response.json()));

  return parsed.success ? parsed.data.tracks : [];
};

/**
 * Reads what can be said about an artist beyond the songs of theirs in the library: a few sentences
 * about them, and their albums the library does not have yet.
 *
 * @param artistId - The artist.
 * @returns What there is to say.
 */
const fetchArtistStory = (artistId: string): Promise<ArtistStory> =>
  readFromServer(`/api/music/artists/${artistId}/story`, ArtistStorySchema);

/**
 * Where a track is streamed from at a quality.
 *
 * @param trackId - The track.
 * @param quality - How much of it to send.
 * @returns The address.
 */
const trackStreamUrl = (trackId: string, quality: AudioQuality): string =>
  `/api/music/tracks/${trackId}/stream?quality=${quality}`;

/**
 * Where an album's cover is read from, whole or narrowed. A server too old to narrow it sends it
 * whole.
 *
 * @param albumId - The album.
 * @param size - The narrowed copy wanted, or nothing for the whole cover.
 * @returns The address.
 */
const albumArtworkUrl = (albumId: string, size?: keyof typeof ARTWORK_WIDTHS): string =>
  `/api/music/albums/${albumId}/artwork${size === undefined ? '' : `?size=${size}`}`;

/**
 * Where an artist's picture is read from.
 *
 * @param artistId - The artist.
 * @returns The address.
 */
const artistImageUrl = (artistId: string): string => `/api/music/artists/${artistId}/image`;

/**
 * The address of the wide picture an artist's page is headed with, where one was found for them.
 *
 * @param artistId - The artist.
 * @returns The address.
 */
const artistBannerUrl = (artistId: string): string => `/api/music/artists/${artistId}/banner`;

export type { AlbumOrder, ArtistOrder };

export {
  albumArtworkUrl,
  artistImageUrl,
  artistBannerUrl,
  fetchAlbum,
  fetchAlbums,
  fetchArtist,
  fetchArtistStory,
  fetchArtists,
  fetchLiked,
  fetchLyrics,
  fetchPicks,
  fetchTracks,
  searchMusic,
  setArtistFollowed,
  trackStreamUrl,
};
