import type { MediaRequestKind } from '@ValenceContracts/schemas/MediaRequest';
type AMixProps = {
  mixId: string;
  onAlbum: (albumId: string) => void;
  onArtist: (artistId: string) => void;
  onAskAbout?: (kind: MediaRequestKind, id: string) => void;
  onPlaylist?: (playlistId: string) => void;
  onBack: () => void;
};

export type { AMixProps };
