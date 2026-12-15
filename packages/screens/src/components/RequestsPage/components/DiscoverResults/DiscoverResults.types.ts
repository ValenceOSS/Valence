import type { CatalogueSearch } from '@ValenceContracts/schemas/CatalogueTitle';

type DiscoverKind = 'films' | 'shows' | 'artists' | 'books';

type DiscoverResultsProps = {
  query: string;
  kinds?: ReadonlySet<DiscoverKind>;
  onAsk: (asking: string) => void;
  onSeeAll?: (searching: CatalogueSearch) => void;
};

export type { DiscoverKind, DiscoverResultsProps };
