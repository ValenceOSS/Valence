import type { Glyph } from '../Glyph';

type ComboboxOption = { value: string; label: string; icon?: Glyph; detail?: string; disabled?: boolean };

type ComboboxLook = {
  options: readonly ComboboxOption[];
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'rounded' | 'pill';
  shadow?: boolean;
  icon?: Glyph;
  placeholder?: string;
  creatable?: boolean;
  emptyText?: string;
  addText?: (query: string) => string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  className?: string;
  'aria-label'?: string;
};

type ComboboxProps = ComboboxLook & {
  multiple?: false;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
};

type MultiComboboxProps = ComboboxLook & {
  multiple: true;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
};

export type { ComboboxOption, ComboboxProps, MultiComboboxProps };
