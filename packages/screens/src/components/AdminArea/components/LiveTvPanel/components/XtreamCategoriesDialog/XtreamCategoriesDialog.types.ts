import type { LiveSource } from '@ValenceContracts/schemas/LiveTv';

type XtreamCategoriesDialogProps = {
  source: LiveSource | null;
  onClose: () => void;
  onChanged: () => void;
};

export type { XtreamCategoriesDialogProps };
