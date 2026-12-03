import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';

type AskableMusicTileProps = {
  title: CatalogueTitle;
  onAsk: (asking: string) => void;
  badge?: string;
  detail?: string;
};

export type { AskableMusicTileProps };
