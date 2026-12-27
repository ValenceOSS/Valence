import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';

type CatalogueTileProps = {
  title: CatalogueTitle;
  subtitle?: string | undefined;
  onAsk: (asking: string) => void;
};

export type { CatalogueTileProps };
