import type { CatalogueTrack } from '@ValenceContracts/schemas/CatalogueTitle';

type AlbumTracksProps = {
  tracks: readonly CatalogueTrack[];
  label: string | null;
  artist: string;
  onArtist?: (() => void) | undefined;
  onRequest?: ((track: CatalogueTrack) => void) | undefined;
};

export type { AlbumTracksProps };
