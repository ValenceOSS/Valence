import type {
  ImportPlaylist,
  ListenBrainzPlaylists,
  PlaylistImportResult,
} from '@ValenceContracts/schemas/PlaylistImport';
import type { PlaylistImportSource } from '@ValenceContracts/schemas/PlaylistImportSource';
import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';
import type { PlaylistArtwork, PlaylistService } from '@ValenceServer/playlists/PlaylistService';
import type { Viewer } from '@ValenceServer/visibility/Viewer';
import type { ImportedList } from './ImportedSong';
import type { PlaylistImportStore } from './PlaylistImportStore';

type PlaylistImports = {
  listenBrainz: (user: string) => Promise<ListenBrainzPlaylists['playlists']>;
  start: (
    viewer: Viewer,
    asked: ImportPlaylist,
  ) => Promise<PlaylistImportResult | 'unread' | 'noKey' | null>;
  bringUpToDate: (viewer: Viewer, playlistId: string) => Promise<void>;
  follow: (viewer: Viewer, playlistId: string) => Promise<boolean>;
};

type PlaylistImportsOptions = {
  playlists: PlaylistService;
  store: PlaylistImportStore;
  read: (source: PlaylistImportSource) => Promise<ImportedList | 'noKey' | null>;
  listenBrainz: (user: string) => Promise<ListenBrainzPlaylists['playlists']>;
  coverOf?: (source: PlaylistImportSource) => Promise<PlaylistArtwork | null>;
  now?: () => number;
};

const MOST_SONGS = 2000;

const LONGEST_NAME = 300;

const SYNCED_EVERY_MS = 6 * 60 * 60 * 1000;

/**
 * Brings playlists in from elsewhere: a file of any kind people export, a public Spotify, YouTube
 * Music or ListenBrainz playlist, or a Last.fm user's loved or most played tracks. Each song is matched to the library's copy where
 * there is one and kept as a missing song where there is not, to be requested or filled in once the
 * library has it. One from anywhere but a file can be kept in step, brought up to date when its
 * owner opens it, at most every few hours.
 *
 * @param options - The playlists, where synced ones are remembered, and how each source is read.
 * @returns The imports.
 */
const createPlaylistImports = ({
  playlists,
  store,
  read,
  listenBrainz,
  coverOf = () => Promise.resolve(null),
  now = Date.now,
}: PlaylistImportsOptions): PlaylistImports => {
  /**
   * Gives a playlist the cover its source is drawn with, where the source has one.
   *
   * @param viewer - Whose playlist it is.
   * @param playlistId - The playlist.
   * @param source - Where it was read from.
   */
  const coverWith = async (
    viewer: Viewer,
    playlistId: string,
    source: PlaylistImportSource,
  ): Promise<void> => {
    const cover = await coverOf(source).catch(() => null);

    if (cover !== null) {
      await playlists.saveArtwork(viewer, playlistId, cover);
    }
  };

  const entriesOf = async (viewer: Viewer, list: ImportedList) => {
    const songs = list.songs
      .slice(0, MOST_SONGS)
      .map((song) => ({
        title: song.title.trim().slice(0, LONGEST_NAME),
        artist: song.artist.trim().slice(0, LONGEST_NAME),
        album: song.album?.trim().slice(0, LONGEST_NAME) || null,
      }))
      .filter((song) => song.title !== '' && song.artist !== '');
    const found = await playlists.findSongs(viewer, songs);
    const entries = songs.map(
      (song, at): string | PlaylistMissingSong => found[at] ?? { ...song, releaseId: null },
    );

    return {
      entries,
      matched: found.filter((id) => id !== null).length,
      skipped: list.skipped + (list.songs.length - songs.length),
    };
  };

  return {
    listenBrainz,

    start: async (viewer, asked) => {
      if (asked.keepsSynced === true) {
        const kept = new Set(await store.playlistsFrom(asked.source));
        const already = (await playlists.list(viewer)).find(
          (playlist) => playlist.isMine && kept.has(playlist.id),
        );

        if (already !== undefined) {
          if (!already.hasOwnArtwork) {
            await coverWith(viewer, already.id, asked.source);
          }

          return {
            playlistId: already.id,
            name: already.name,
            songs: already.entryCount + already.missingCount,
            matched: already.entryCount,
            skipped: 0,
          };
        }
      }

      const list = await read(asked.source);

      if (list === null || list === 'noKey') {
        return list ?? 'unread';
      }

      const name = asked.name ?? list.name ?? asked.source.kind;
      const made = await playlists.create(viewer, { name: name.slice(0, 100) });

      if (made === null) {
        return null;
      }

      const { entries, matched, skipped } = await entriesOf(viewer, list);

      await playlists.add(viewer, made.id, entries);
      await coverWith(viewer, made.id, asked.source);

      if (asked.keepsSynced === true && asked.source.kind !== 'file') {
        await store.keep(made.id, asked.source, asked.isPreview !== true);
      }

      return { playlistId: made.id, name: made.name, songs: entries.length, matched, skipped };
    },

    follow: async (viewer, playlistId) => {
      const shown = (await playlists.list(viewer)).find((playlist) => playlist.id === playlistId);

      if (shown?.isMine !== true || !shown.isPreview) {
        return false;
      }

      await store.follow(playlistId);

      return true;
    },

    bringUpToDate: async (viewer, playlistId) => {
      const synced = await store.read(playlistId);

      if (synced === null) {
        return;
      }

      const shown = (await playlists.list(viewer)).find((playlist) => playlist.id === playlistId);

      if (shown?.isMine === true && !shown.hasOwnArtwork) {
        await coverWith(viewer, playlistId, synced.source);
      }

      if (now() - synced.syncedAt.getTime() < SYNCED_EVERY_MS) {
        return;
      }

      const list = await read(synced.source);
      const replaced =
        list === null || list === 'noKey'
          ? 0
          : await playlists.replaceEntries(
              viewer,
              playlistId,
              (await entriesOf(viewer, list)).entries,
            );

      if (replaced !== null) {
        await store.keep(playlistId, synced.source);
      }
    },
  };
};

export type { PlaylistImports };

export { createPlaylistImports };
