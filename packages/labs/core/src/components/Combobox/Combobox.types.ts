import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type ComboboxOption = {
  value: string;
  label: string;
  icon?: Glyph | undefined;
  detail?: string | undefined;
  disabled?: boolean | undefined;
};

type ComboboxLook = {
  options: readonly ComboboxOption[];
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | undefined;
  shape?: 'rounded' | 'pill' | undefined;
  shadow?: boolean | undefined;
  icon?: Glyph | undefined;
  placeholder?: string | undefined;
  creatable?: boolean | undefined;
  emptyText?: string | undefined;
  addText?: ((query: string) => string) | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  required?: boolean | undefined;
  name?: string | undefined;
  className?: string | undefined;
  'aria-label'?: string;
};

type ComboboxProps = ComboboxLook & {
  multiple?: false | undefined;
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?: (value: string | null) => void;
};

type MultiComboboxProps = ComboboxLook & {
  multiple: true;
  value?: readonly string[] | undefined;
  defaultValue?: readonly string[] | undefined;
  onValueChange?: ((value: string[]) => void) | undefined;
  sortable?: boolean | undefined;
  separator?: string | undefined;
};

export type { ComboboxOption, ComboboxProps, MultiComboboxProps };
