import type { IndexerCategory } from '@ValenceContracts/schemas/Indexer';

type CategoryPickerProps = {
  categories: readonly IndexerCategory[];
  chosen: readonly number[];
  onChange: (chosen: number[]) => void;
};

export type { CategoryPickerProps };
