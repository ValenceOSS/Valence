import type { ImportedSong } from '@ValenceServer/playlists/import/ImportedSong';
import type { PhotoFrame } from '@ValenceContracts/schemas/ViewerProfile';
import type {
  CreatePlaylist,
  PlaylistDetail,
  PlaylistMissingSong,
  PlaylistSummary,
  UpdatePlaylist,
} from '@ValenceContracts/schemas/Playlist';
import type { Viewer } from '@ValenceServer/visibility/Viewer';
import type { PictureFault } from '@ValenceServer/profiles/whatIsWrongWithThePicture';

type PlaylistArtwork = {
  body: Uint8Array;
  contentType: string;
};

type PlaylistService = {
  list: (viewer: Viewer) => Promise<PlaylistSummary[]>;
  read: (viewer: Viewer, playlistId: string) => Promise<PlaylistDetail | null>;
  fillsItself: (viewer: Viewer, playlistId: string) => Promise<boolean>;
  create: (viewer: Viewer, input: CreatePlaylist) => Promise<PlaylistSummary | null>;
  update: (
    viewer: Viewer,
    playlistId: string,
    patch: UpdatePlaylist,
  ) => Promise<PlaylistSummary | null>;
  remove: (viewer: Viewer, playlistId: string, mayClearAbandoned: boolean) => Promise<boolean>;
  findSongs: (viewer: Viewer, songs: readonly ImportedSong[]) => Promise<(string | null)[]>;
  replaceEntries: (
    viewer: Viewer,
    playlistId: string,
    items: readonly (string | (PlaylistMissingSong & { albumType?: 'single' | 'ep' }))[],
  ) => Promise<number | null>;
  add: (
    viewer: Viewer,
    playlistId: string,
    items: readonly (string | (PlaylistMissingSong & { albumType?: 'single' | 'ep' }))[],
  ) => Promise<number | null>;
  move: (
    viewer: Viewer,
    playlistId: string,
    entryId: string,
    afterEntryId: string | null,
  ) => Promise<boolean>;
  drop: (viewer: Viewer, playlistId: string, entryId: string) => Promise<boolean>;
  link: (viewer: Viewer, playlistId: string, entryId: string, trackId: string) => Promise<boolean>;
  unlink: (viewer: Viewer, playlistId: string, entryId: string) => Promise<boolean>;
  dropMany: (
    viewer: Viewer,
    playlistId: string,
    entryIds: readonly string[],
  ) => Promise<number | null>;
  readArtwork: (viewer: Viewer, playlistId: string) => Promise<PlaylistArtwork | null>;
  saveArtwork: (
    viewer: Viewer,
    playlistId: string,
    artwork: PlaylistArtwork,
    frame?: PhotoFrame | null,
  ) => Promise<PictureFault | null>;
  dropArtwork: (viewer: Viewer, playlistId: string) => Promise<boolean>;
};

export type { PlaylistArtwork, PlaylistService };
