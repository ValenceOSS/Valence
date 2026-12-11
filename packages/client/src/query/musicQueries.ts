import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { fetchSongs } from '@ValenceClient/music/fetchSongs';
import { fetchArtistDiscography } from '@ValenceClient/music/fetchArtistDiscography';
import { fetchArtistTopSongs } from '@ValenceClient/music/fetchArtistTopSongs';
import { fetchMusicPreferences } from '@ValenceClient/music/fetchMusicPreferences';
import type { SongsWanted } from '@ValenceClient/music/SongsWanted';
import { SUGGESTED_MIX_KINDS } from '@ValenceClient/music/SUGGESTED_MIX_KINDS';
import {
  fetchAlbum,
  fetchAlbums,
  fetchArtist,
  fetchArtistStory,
  fetchArtists,
  fetchLiked,
  fetchLyrics,
  fetchTracks,
  searchMusic,
} from '@ValenceClient/music/fetchMusic';
import { fetchPlaylist, fetchPlaylists } from '@ValenceClient/music/fetchPlaylists';
import { fetchMusicDevices } from '@ValenceClient/music/musicDevices';
import { fetchMix, fetchMixes } from '@ValenceClient/music/fetchMixes';
import { fetchRecentlyPlayed } from '@ValenceClient/music/fetchRecentlyPlayed';
import { fetchPlaylistFolders } from '@ValenceClient/music/fetchPlaylistFolders';
import { fetchEditorsShelves } from '@ValenceClient/music/fetchEditorsShelves';
import { fetchMusicGenres } from '@ValenceClient/music/fetchMusicGenres';
import type { AlbumOrder, ArtistOrder } from '@ValenceClient/music/fetchMusic';
import { readEveryPage } from '@ValenceClient/query/readEveryPage';

const MIXES_ASKED_EVERY_MS = 15_000;

const EDITORS_ASKED_AGAIN = 60;

const EDITORS_ASKED_EVERY_MS = 5_000;

const MIXES_ASKED_AGAIN = 12;

const MOST_ALBUMS_ON_A_PAGE = 500;

const MOST_ARTISTS_ON_A_PAGE = 1000;

const ARTIST_FRESH_MS = 15 * 60_000;

const ARTIST_KEPT_MS = 60 * 60_000;

const STORY_KEPT_MS = 60 * 60 * 1000;
const MUSIC = ['music'] as const;

const PLAYLISTS = [...MUSIC, 'playlists'] as const;

/**
 * The albums in every music library this profile can see.
 *
 * @param order - Newest first, by title, by year, or only those this profile has played, latest
 *   first.
 * @param onlyCompilations - Whether only compilations are wanted, the albums of many artists.
 * @returns The query, for every album, however many pages that takes.
 */
const albums = (order: AlbumOrder = 'recent', onlyCompilations = false) =>
  queryOptions({
    queryKey: [...MUSIC, 'albums', order, ...(onlyCompilations ? ['compilations'] : [])],
    queryFn: () =>
      readEveryPage(
        async (offset, limit) => fetchAlbums(order, limit, offset, onlyCompilations),
        MOST_ALBUMS_ON_A_PAGE,
      ),
  });

/**
 * The artists this profile can see, or only the ones it follows.
 *
 * @param onlyFavourites - Whether to read only followed artists.
 * @param order - Alphabetically, or those whose music was added latest first.
 * @returns The query, for every artist, however many pages that takes.
 */
const artists = (onlyFavourites = false, order: ArtistOrder = 'title') =>
  queryOptions({
    queryKey: [
      ...MUSIC,
      'artists',
      onlyFavourites ? 'followed' : 'all',
      ...(order === 'title' ? [] : [order]),
    ],
    queryFn: () =>
      readEveryPage(
        async (offset, limit) => fetchArtists(onlyFavourites, limit, offset, order),
        MOST_ARTISTS_ON_A_PAGE,
      ),
  });

/**
 * One album and its tracks.
 *
 * @param albumId - The album.
 * @returns The query.
 */
const album = (albumId: string) =>
  queryOptions({ queryKey: [...MUSIC, 'album', albumId], queryFn: () => fetchAlbum(albumId) });

/**
 * One artist and everything of theirs, which changes only when the library does, so it is kept far
 * longer than most answers and going back to an artist shows them at once.
 *
 * @param artistId - The artist.
 * @returns The query.
 */
const artist = (artistId: string) =>
  queryOptions({
    queryKey: [...MUSIC, 'artist', artistId],
    queryFn: () => fetchArtist(artistId),
    staleTime: ARTIST_FRESH_MS,
    gcTime: ARTIST_KEPT_MS,
  });

/**
 * What can be said about an artist beyond their songs in the library, which changes slowly enough
 * to keep for an hour.
 *
 * @param artistId - The artist.
 * @returns The query.
 */
const artistStory = (artistId: string) =>
  queryOptions({
    queryKey: [...MUSIC, 'artist', artistId, 'story'],
    queryFn: () => fetchArtistStory(artistId),
    staleTime: STORY_KEPT_MS,
  });

/**
 * Tracks by id, in order.
 *
 * @param ids - The tracks.
 * @returns The query.
 */
const tracks = (ids: readonly string[]) =>
  queryOptions({ queryKey: [...MUSIC, 'tracks', ...ids], queryFn: () => fetchTracks(ids) });

/**
 * The songs this profile has liked.
 *
 * @returns The query.
 */
const liked = () => queryOptions({ queryKey: [...MUSIC, 'liked'], queryFn: fetchLiked });

/**
 * Everything an artist has put out, and which of it is in the library. Not retried: an artist
 * MusicBrainz does not know is an answer, and the page shows the library alone.
 *
 * @param artistId - The artist.
 * @returns The query.
 */
const discography = (artistId: string) =>
  queryOptions({
    queryKey: [...MUSIC, 'discography', artistId],
    queryFn: ({ signal }) => fetchArtistDiscography(artistId, signal),
    retry: false,
    staleTime: 60 * 60_000,
  });

/**
 * An artist's most played songs on Deezer, with the library's copy of each it has, asked
 * again whenever none came back, as when Deezer was too slow to wait on.
 *
 * @param artist - The artist's name.
 * @returns The query.
 */
const topSongs = (artist: string) =>
  queryOptions({
    queryKey: [...MUSIC, 'top-songs', artist],
    queryFn: ({ signal }) => fetchArtistTopSongs(artist, signal),
    retry: false,
    staleTime: (query) => (query.state.data?.songs.length === 0 ? 0 : 60 * 60_000),
  });

const SONGS_A_PAGE = 100;

/**
 * Every song this profile may hear, a page at a time, in the order and narrowed the way asked.
 *
 * @param wanted - The order, and what to narrow the songs to.
 * @returns The query.
 */
const songs = (wanted: SongsWanted) =>
  infiniteQueryOptions({
    queryKey: [...MUSIC, 'songs', wanted],
    queryFn: ({ pageParam }) => fetchSongs(wanted, pageParam, SONGS_A_PAGE),
    initialPageParam: 0,
    getNextPageParam: (last, all) => {
      const read = all.reduce((sum, page) => sum + page.tracks.length, 0);

      return read < last.total && last.tracks.length > 0 ? read : undefined;
    },
  });

/**
 * What a search matched.
 *
 * @param query - What was typed.
 * @returns The query.
 */
const search = (query: string) =>
  queryOptions({
    queryKey: [...MUSIC, 'search', query],
    queryFn: () => searchMusic(query),
    enabled: query.trim() !== '',
  });

/**
 * A track's lyrics, kept for as long as a song lasts since they never change mid-listen.
 *
 * @param trackId - The track.
 * @returns The query.
 */
const lyrics = (trackId: string) =>
  queryOptions({
    queryKey: [...MUSIC, 'lyrics', trackId],
    queryFn: () => fetchLyrics(trackId),
    staleTime: 10 * 60 * 1000,
  });

/**
 * This profile's playlists and the shared ones.
 *
 * @returns The query.
 */
const playlists = () => queryOptions({ queryKey: [...PLAYLISTS, 'all'], queryFn: fetchPlaylists });

/**
 * The folders this profile keeps its playlists in, and which folder each is filed in, kept under
 * the playlists so whatever reads the playlists again reads where they are filed too.
 *
 * @returns The query.
 */
const playlistFolders = () =>
  queryOptions({ queryKey: [...PLAYLISTS, 'folders'], queryFn: fetchPlaylistFolders });

/**
 * One playlist and its entries. What is read of the playlist itself — its cover, its name, how
 * many songs it holds — is written into the list of playlists too, so every card drawn from that
 * list shows what its page shows.
 *
 * @param playlistId - The playlist.
 * @returns The query.
 */
const playlist = (playlistId: string) =>
  queryOptions({
    queryKey: [...PLAYLISTS, 'one', playlistId],
    queryFn: async ({ client }) => {
      const read = await fetchPlaylist(playlistId);

      client.setQueryData(playlists().queryKey, (list) =>
        list?.map((one) => (one.id === playlistId ? read.playlist : one)),
      );

      return read;
    },
  });

/**
 * Every open copy of Valence this profile has.
 *
 * @returns The query.
 */
const devices = () =>
  queryOptions({ queryKey: [...MUSIC, 'devices'], queryFn: () => fetchMusicDevices() });

/**
 * The mixes Valence has made for this profile today, which change once a day. The ones reaching
 * beyond the library are made on the server after the rest, so until any of them has arrived the
 * mixes are asked for again now and then — for a few minutes at most, in case the server cannot
 * reach the web to make them.
 *
 * @returns The query.
 */
const mixes = () =>
  queryOptions({
    queryKey: [...MUSIC, 'mixes'],
    queryFn: fetchMixes,
    staleTime: 15 * 60_000,
    refetchInterval: ({ state }) =>
      state.data === undefined ||
      state.data.some((mix) => SUGGESTED_MIX_KINDS.has(mix.kind)) ||
      state.dataUpdateCount > MIXES_ASKED_AGAIN
        ? false
        : MIXES_ASKED_EVERY_MS,
  });

/**
 * One of today's mixes, with its songs. Not retried: a mix that is not there today is an answer.
 *
 * @param mixId - Which mix.
 * @returns The query.
 */
const mix = (mixId: string) =>
  queryOptions({
    queryKey: [...MUSIC, 'mixes', mixId],
    queryFn: () => fetchMix(mixId),
    staleTime: 15 * 60_000,
    retry: false,
  });

/**
 * The genres of the albums this profile can hear, for a smart playlist to choose among.
 *
 * @returns The query.
 */
const genres = () =>
  queryOptions({
    queryKey: [...MUSIC, 'genres'],
    queryFn: fetchMusicGenres,
    staleTime: 15 * 60_000,
  });

/**
 * What this profile chose for its music: its country, and how its music home is laid out.
 *
 * @returns The query.
 */
/**
 * The rows of playlists the catalogues' editors are showing, which change through the day at most.
 * Their lead artists are found on the server after the rows, so until every one has arrived the
 * rows are asked for again now and then, for a few minutes at most.
 *
 * @returns The query.
 */
const editors = () =>
  queryOptions({
    queryKey: [...MUSIC, 'editors'],
    queryFn: fetchEditorsShelves,
    staleTime: 60 * 60_000,
    refetchInterval: ({ state }) =>
      state.dataUpdateCount <= EDITORS_ASKED_AGAIN &&
      (state.data ?? []).some((shelf) =>
        shelf.playlists.some((playlist) => playlist.leadArtist === null),
      )
        ? EDITORS_ASKED_EVERY_MS
        : false,
  });

/**
 * The places this profile played music from lately, which change whenever it starts playing
 * something, so they are read again whenever they are shown.
 *
 * @returns The query.
 */
const recentlyPlayed = () =>
  queryOptions({
    queryKey: [...MUSIC, 'recentlyPlayed'],
    queryFn: fetchRecentlyPlayed,
    staleTime: 0,
  });

const preferences = () =>
  queryOptions({
    queryKey: [...MUSIC, 'preferences'],
    queryFn: fetchMusicPreferences,
    staleTime: Infinity,
  });

const musicQueries = {
  preferences,
  album,
  albums,
  artist,
  artistStory,
  artists,
  devices,
  genres,
  key: MUSIC,
  liked,
  songs,
  discography,
  topSongs,
  editors,
  lyrics,
  mix,
  mixes,
  playlist,
  playlists,
  playlistFolders,
  playlistsKey: PLAYLISTS,
  mixesKey: [...MUSIC, 'mixes'] as const,
  topSongsKey: [...MUSIC, 'top-songs'] as const,
  recentlyPlayed,
  search,
  tracks,
};

export { musicQueries };
