import type {
  ImportPlaylist,
  ListenBrainzPlaylists,
  PlaylistImportResult,
} from '@ValenceContracts/schemas/PlaylistImport';
import type { PlaylistImportSource } from '@ValenceContracts/schemas/PlaylistImportSource';
import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';
import type { PlaylistService } from '@ValenceServer/playlists/PlaylistService';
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
};

type PlaylistImportsOptions = {
  playlists: PlaylistService;
  store: PlaylistImportStore;
  read: (source: PlaylistImportSource) => Promise<ImportedList | 'noKey' | null>;
  listenBrainz: (user: string) => Promise<ListenBrainzPlaylists['playlists']>;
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
  now = Date.now,
}: PlaylistImportsOptions): PlaylistImports => {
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

      if (asked.keepsSynced === true && asked.source.kind !== 'file') {
        await store.keep(made.id, asked.source);
      }

      return { playlistId: made.id, name: made.name, songs: entries.length, matched, skipped };
    },

    bringUpToDate: async (viewer, playlistId) => {
      const synced = await store.read(playlistId);

      if (synced === null || now() - synced.syncedAt.getTime() < SYNCED_EVERY_MS) {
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
