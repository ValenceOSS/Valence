import type { MediaRequestKind } from '@ValenceContracts/schemas/MediaRequest';
type APlaylistProps = {
  playlistId: string;
  isRequestingMissing?: boolean;
  onAlbum: (albumId: string) => void;
  onArtist: (artistId: string) => void;
  onAskAbout?: (kind: MediaRequestKind, id: string) => void;
  onBack: () => void;
};

export type { APlaylistProps };
