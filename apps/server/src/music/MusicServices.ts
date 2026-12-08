import type { MusicPreferenceStore } from '@ValenceServer/music/preferences/MusicPreferenceStore';
import type { Viewer } from '@ValenceServer/visibility/Viewer';
import type { ArtistDiscography } from '@ValenceContracts/schemas/ArtistDiscography';
import type { TranscoderStreamedFile } from '@ValenceServer/transcoder/TranscoderClient';
import type { PlaylistService } from '@ValenceServer/playlists/PlaylistService';
import type { PlaylistImports } from '@ValenceServer/playlists/import/createPlaylistImports';
import type { MusicDevices } from './createMusicDevices';
import type { Mixes } from './mixes/createMixes';
import type { MusicService, TrackFile } from './MusicService';
import type { Rendition } from './renditionFor';
import type { CataloguePictures } from './web/createCataloguePictures';
import type { AlbumCorrections } from './web/createAlbumCorrections';
import type { ArtistStories } from './web/createArtistStories';
import type { ArtistMerges } from './createArtistMerges';

type MusicServices = {
  library: MusicService;
  playlists: PlaylistService;
  devices: MusicDevices;
  mixes?: Mixes;
  imports?: PlaylistImports;
  pictures: CataloguePictures;
  corrections: AlbumCorrections;
  merges: ArtistMerges;
  stories: ArtistStories;
  stream: (
    file: TrackFile,
    rendition: Rendition,
    range: string | null,
  ) => Promise<TranscoderStreamedFile | null>;
  readImage: (path: string) => Promise<Uint8Array | null>;
  discography?: (viewer: Viewer, artistId: string) => Promise<ArtistDiscography | null>;
  preferences?: MusicPreferenceStore;
};

export type { MusicServices };
