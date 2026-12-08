import type { DiscographyRelease } from '@ValenceContracts/schemas/ArtistDiscography';

type ArtistDiscographyProps = {
  releases: readonly DiscographyRelease[];
  onLibraryOnly?: () => void;
};

export type { ArtistDiscographyProps };
