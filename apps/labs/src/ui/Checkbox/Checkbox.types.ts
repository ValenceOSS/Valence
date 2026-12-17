import type { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import type { ComponentProps, ReactNode } from 'react';

type CheckboxProps = Omit<ComponentProps<typeof BaseCheckbox.Root>, 'className' | 'children' | 'render'> & {
  label?: ReactNode;
  description?: ReactNode;
  hideLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
  look?: 'plain' | 'card';
  className?: string;
};

type CheckboxGroupProps = {
  label?: ReactNode;
  description?: ReactNode;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  allValues?: string[];
  disabled?: boolean;
  look?: 'stack' | 'grid';
  className?: string;
  children?: ReactNode;
};

export type { CheckboxGroupProps, CheckboxProps };
