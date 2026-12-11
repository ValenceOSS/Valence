import type { CatalogueTrack } from '@ValenceContracts/schemas/CatalogueTitle';

type TheTracksProps = {
  tracks: readonly CatalogueTrack[];
  label: string | null;
  onRequest?: ((track: CatalogueTrack) => void) | undefined;
};

export type { TheTracksProps };
