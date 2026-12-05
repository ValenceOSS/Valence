import type { XtreamCategory } from '@ValenceContracts/schemas/LiveTv';

type XtreamCategoryPickerProps = {
  categories: readonly XtreamCategory[];
  chosen: ReadonlySet<string>;
  onChange: (chosen: Set<string>) => void;
  isDisabled?: boolean;
};

export type { XtreamCategoryPickerProps };
