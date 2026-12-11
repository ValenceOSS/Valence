import { createSortedRowModel, rowSortingFeature, tableFeatures } from '@tanstack/react-table';

const trackListFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
});

export { trackListFeatures };
