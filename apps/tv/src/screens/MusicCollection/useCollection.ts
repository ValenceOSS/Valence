import { useQuery } from '@tanstack/react-query';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { albumItem } from '@ValenceTv/music/albumItem';
import { artistItem } from '@ValenceTv/music/artistItem';
import { LIKED_SONGS } from '@ValenceTv/music/LIKED_SONGS';
import { mixItem } from '@ValenceTv/music/mixItem';
import { playlistItem } from '@ValenceTv/music/playlistItem';
import { mixTopSongs } from '@ValenceClient/music/mixTopSongs';
import type { QueueSource } from '@ValenceClient/music/playQueue';
import type { MusicTrack } from '@ValenceContracts/schemas/Music';
import type { MusicItem } from '@ValenceTv/music/MusicItem';
import type { ListenedView } from '@ValenceTv/music/ListenedView';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const ARTIST_ROWS_AT_FIRST = 10;

type MissingSong = {
  before: number;
  title: string;
  artist: string;
  album: string | null;
  releaseId: string | null;
  seconds: number | null;
  previewUrl: string | null;
  isRequested: boolean;
};

type Collection = {
  item: MusicItem;
  by: string | null;
  facts: string;
  tracks: readonly MusicTrack[];
  missing: readonly MissingSong[];
  albums: readonly MusicItem[];
  source: QueueSource;
  isOrdered: boolean;
  showsAlbum: boolean;
  rowsAtFirst: number | null;
};

/**
 * Says how long a list of songs lasts, as the web says it.
 *
 * @param tracks - The songs.
 * @returns How many there are and how long they last together.
 */
const lengthOf = (tracks: readonly MusicTrack[]): string => {
  const minutes = Math.round(tracks.reduce((all, track) => all + track.durationSeconds, 0) / 60);
  const songs = sayCount('common.count.songs', tracks.length);

  return minutes < 60
    ? say('common.songsAndMinutes', { songs, minutes: minutes.toString() })
    : say('tv.musicCollection.useCollection.songsValueHrValue2Min', {
        songs,
        value: Math.floor(minutes / 60).toString(),
        value2: (minutes % 60).toString(),
      });
};

/**
 * Reads what a page of the music section holds — an album, an artist, a playlist, a mix Valence
 * made or somebody's liked songs — as one shape: what it is, the songs on it, and, for an artist,
 * their most played songs on Deezer, ten at first; the songs a playlist, a mix or an artist's
 * most played names that the library lacks are kept apart, each in its place, to preview, and
 * their albums.
 *
 * @param view - The page.
 * @returns What it holds, or nothing while it is read.
 */
const useCollection = (view: ListenedView): Collection | null => {
  const album = useQuery({
    ...musicQueries.album(view.kind === 'album' ? view.id : ''),
    enabled: view.kind === 'album',
  });
  const artist = useQuery({
    ...musicQueries.artist(view.kind === 'artist' ? view.id : ''),
    enabled: view.kind === 'artist',
  });
  const top = useQuery({
    ...musicQueries.topSongs(artist.data?.artist.name ?? ''),
    enabled: view.kind === 'artist' && artist.data !== undefined,
  });
  const playlist = useQuery({
    ...musicQueries.playlist(view.kind === 'playlist' ? view.id : ''),
    enabled: view.kind === 'playlist',
  });
  const liked = useQuery({ ...musicQueries.liked(), enabled: view.kind === 'liked' });
  const mix = useQuery({
    ...musicQueries.mix(view.kind === 'mix' ? view.id : ''),
    enabled: view.kind === 'mix',
  });

  if (view.kind === 'album' && album.data !== undefined) {
    const { tracks } = album.data;
    const item = albumItem(album.data.album);

    return {
      item,
      by: album.data.album.artist.name,
      facts: [album.data.album.year?.toString(), lengthOf(tracks)].filter(Boolean).join(' · '),
      tracks,
      missing: [],
      albums: [],
      source: { kind: 'album', id: view.id, name: item.title },
      isOrdered: false,
      showsAlbum: false,
      rowsAtFirst: null,
    };
  }

  if (view.kind === 'artist' && artist.data !== undefined && !top.isPending) {
    const item = artistItem(artist.data.artist);
    const mixed = mixTopSongs(artist.data.popular, top.data?.songs ?? []);

    return {
      item,
      by: null,
      facts: [
        sayCount('common.count.albums', artist.data.artist.albumCount),
        sayCount('common.count.songs', artist.data.artist.trackCount),
      ].join(' · '),
      tracks: mixed.tracks,
      missing: mixed.missing.map(({ before, song }) => ({
        before,
        title: song.title,
        artist: item.title,
        album: song.album,
        releaseId: null,
        seconds: song.seconds,
        previewUrl: song.previewUrl,
        isRequested: song.isRequested === true,
      })),
      albums: [...artist.data.albums, ...artist.data.appearsOn].map(albumItem),
      source: { kind: 'artist', id: view.id, name: item.title },
      isOrdered: false,
      showsAlbum: true,
      rowsAtFirst: ARTIST_ROWS_AT_FIRST,
    };
  }

  if (view.kind === 'playlist' && playlist.data !== undefined) {
    const tracks: MusicTrack[] = [];
    const missing: MissingSong[] = [];

    for (const entry of playlist.data.entries) {
      if (entry.item?.track !== null && entry.item?.track !== undefined) {
        tracks.push(entry.item.track);
      } else if (entry.missing !== null) {
        missing.push({
          before: tracks.length,
          title: entry.missing.title,
          artist: entry.missing.artist,
          album: entry.missing.album,
          releaseId: entry.missing.releaseId,
          seconds: entry.missing.seconds ?? null,
          previewUrl: entry.missing.previewUrl ?? null,
          isRequested: entry.missing.isRequested === true,
        });
      }
    }

    const item = playlistItem(playlist.data.playlist);

    return {
      item,
      by: playlist.data.playlist.owner?.name ?? null,
      facts: lengthOf(tracks),
      tracks,
      missing,
      albums: [],
      source: { kind: 'playlist', id: view.id, name: item.title },
      isOrdered: playlist.data.playlist.isOrdered,
      showsAlbum: true,
      rowsAtFirst: null,
    };
  }

  if (view.kind === 'mix' && mix.data !== undefined) {
    const item = mixItem(mix.data);

    return {
      item,
      by: null,
      facts: [mix.data.detail, lengthOf(mix.data.tracks)].filter(Boolean).join(' · '),
      tracks: mix.data.tracks,
      missing: mix.data.suggested.map((song) => ({
        before: song.before,
        title: song.title,
        artist: song.artist,
        album: song.album,
        releaseId: null,
        seconds: song.seconds ?? null,
        previewUrl: song.previewUrl ?? null,
        isRequested: song.isRequested === true,
      })),
      albums: [],
      source: { kind: 'tracks', id: view.id, name: item.title, isMix: true },
      isOrdered: false,
      showsAlbum: true,
      rowsAtFirst: null,
    };
  }

  if (view.kind === 'liked' && liked.data !== undefined) {
    return {
      item: LIKED_SONGS,
      by: null,
      facts: lengthOf(liked.data),
      tracks: liked.data,
      missing: [],
      albums: [],
      source: { kind: 'liked', id: null, name: LIKED_SONGS.title },
      isOrdered: false,
      showsAlbum: true,
      rowsAtFirst: null,
    };
  }

  return null;
};

export type { Collection, MissingSong };

export { useCollection };
