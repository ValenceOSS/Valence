import type { BookFormat } from '@ValenceContracts/schemas/MediaRequest';

type BookFormatChooserProps = {
  value: readonly BookFormat[];
  onChange: (formats: BookFormat[]) => void;
  offered?: readonly BookFormat[];
};

export type { BookFormatChooserProps };
