import type { Select as BaseSelect } from '@base-ui/react/select';
import type { ComponentProps, ReactNode } from 'react';
import type { Glyph } from '../Glyph';

type SelectLook = {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'rounded' | 'pill';
  shadow?: boolean;
  icon?: Glyph;
  placeholder?: string;
  showDetail?: boolean;
  className?: string;
  children: ReactNode;
};

type SelectProps = SelectLook & Omit<ComponentProps<typeof BaseSelect.Root<string, false>>, 'children' | 'items' | 'multiple'> & { multiple?: false };

type MultiSelectProps = SelectLook & Omit<ComponentProps<typeof BaseSelect.Root<string, true>>, 'children' | 'items' | 'multiple'> & { multiple: true };

type SelectItemProps = Omit<ComponentProps<typeof BaseSelect.Item>, 'className' | 'children' | 'value'> & {
  value: string;
  children: string;
  icon?: Glyph;
  detail?: string;
};

export type { MultiSelectProps, SelectItemProps, SelectProps };
