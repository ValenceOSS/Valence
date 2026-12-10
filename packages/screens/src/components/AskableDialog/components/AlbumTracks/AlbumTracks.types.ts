import type { CatalogueTrack } from '@ValenceContracts/schemas/CatalogueTitle';

type AlbumTracksProps = {
  tracks: readonly CatalogueTrack[];
  label: string | null;
  artist?: string | null;
  onArtist?: (() => void) | undefined;
};

export type { AlbumTracksProps };
