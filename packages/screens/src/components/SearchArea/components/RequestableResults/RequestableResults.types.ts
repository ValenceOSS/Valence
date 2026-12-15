import type { CSSProperties } from 'react';
import type { CatalogueSearch } from '@ValenceContracts/schemas/CatalogueTitle';
import type { DiscoverKind } from '@ValenceScreens/components/RequestsPage/components/DiscoverResults/DiscoverResults.types';

type RequestableResultsProps = {
  query: string;
  kinds?: ReadonlySet<DiscoverKind>;
  onAsk: (asking: string) => void;
  onSeeAll?: (searching: CatalogueSearch) => void;
  className?: string;
  style?: CSSProperties;
};

export type { RequestableResultsProps };
