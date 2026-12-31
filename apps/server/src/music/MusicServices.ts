import type { SongPreviews } from "@ValenceServer/music/web/createSongPreviews";
import type { MusicPreferenceStore } from "@ValenceServer/music/preferences/MusicPreferenceStore";
import type { MusicPlayedFromStore } from "@ValenceServer/music/recent/MusicPlayedFromStore";
import type { PlaylistFolderStore } from "@ValenceServer/playlists/folders/PlaylistFolderStore";
import type { Viewer } from "@ValenceServer/visibility/Viewer";
import type { ArtistDiscography } from "@ValenceContracts/schemas/ArtistDiscography";
import type { ArtistTopSongs } from "@ValenceContracts/schemas/ArtistTopSongs";
import type { TranscoderStreamedFile } from "@ValenceServer/transcoder/TranscoderClient";
import type { PlaylistService } from "@ValenceServer/playlists/PlaylistService";
import type { PlaylistImports } from "@ValenceServer/playlists/import/createPlaylistImports";
import type { MusicDevices } from "@ValenceServer/music/createMusicDevices";
import type { Mixes } from "@ValenceServer/music/mixes/createMixes";
import type { MusicService, TrackFile } from "@ValenceServer/music/MusicService";
import type { Rendition } from "@ValenceServer/music/renditionFor";
import type { CataloguePictures } from "@ValenceServer/music/web/createCataloguePictures";
import type { AlbumCorrections } from "@ValenceServer/music/web/createAlbumCorrections";
import type { ArtistStories } from "@ValenceServer/music/web/createArtistStories";
import type { ArtistMerges } from "@ValenceServer/music/createArtistMerges";
import type { EditorsShelves } from "@ValenceServer/music/editors/createEditorsShelves";
import type { FlagCovers } from "@ValenceServer/music/editors/createFlagCovers";
import type { CityPictures } from "@ValenceServer/music/editors/createCityPictures";
import type { MusicPlays } from "@ValenceServer/music/mixes/MusicPlays";

type MusicServices = {
  library: MusicService;
  playlists: PlaylistService;
  devices: MusicDevices;
  mixes?: Mixes;
  editors?: EditorsShelves;
  flagCovers?: FlagCovers;
  cityPictures?: CityPictures;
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
  topSongs?: (viewer: Viewer, artist: string) => Promise<ArtistTopSongs>;
  previews?: SongPreviews;
  preferences?: MusicPreferenceStore;
  playedFrom?: MusicPlayedFromStore;
  folders?: PlaylistFolderStore;
  plays?: MusicPlays;
};

export type { MusicServices };
