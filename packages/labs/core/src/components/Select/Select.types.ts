import type { Select as BaseSelect } from '@base-ui/react/select';
import type { ComponentProps, ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type SelectLook = {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | undefined;
  shape?: 'rounded' | 'pill' | undefined;
  shadow?: boolean | undefined;
  icon?: Glyph | undefined;
  placeholder?: string | undefined;
  showDetail?: boolean | undefined;
  className?: string | undefined;
  children: ReactNode;
  'aria-label'?: string | undefined;
};

type SelectProps = SelectLook &
  Omit<ComponentProps<typeof BaseSelect.Root<string, false>>, 'children' | 'items' | 'multiple'> & {
    multiple?: false | undefined;
  };

type MultiSelectProps = SelectLook &
  Omit<ComponentProps<typeof BaseSelect.Root<string, true>>, 'children' | 'items' | 'multiple'> & {
    multiple: true;
  };

type SelectItemProps = Omit<
  ComponentProps<typeof BaseSelect.Item>,
  'className' | 'children' | 'value'
> & {
  value: string;
  children: string;
  icon?: Glyph | undefined;
  detail?: string | undefined;
};

export type { MultiSelectProps, SelectItemProps, SelectProps };
