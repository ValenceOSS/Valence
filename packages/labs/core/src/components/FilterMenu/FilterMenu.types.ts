import type { ButtonVariant } from '@ValenceLabs/core/components/Button/Button.types';

type FilterOption = {
  id: string;
  label: string;
};

type FilterGroup = {
  name: string;
  options: readonly FilterOption[];
  isSingle?: boolean | undefined;
};

type FilterMenuProps = {
  label: string;
  groups: readonly FilterGroup[];
  selected: ReadonlySet<string>;
  onChange: (next: ReadonlySet<string>) => void;
  filtersLabel?: string | undefined;
  clearLabel?: string | undefined;
  countLabel?: ((count: number) => string) | undefined;
  showsWords?: boolean | undefined;
  size?: 'xs' | 'sm' | 'md' | undefined;
  variant?: ButtonVariant | undefined;
  shape?: 'rounded' | 'pill' | undefined;
};

export type { FilterGroup, FilterMenuProps, FilterOption };
