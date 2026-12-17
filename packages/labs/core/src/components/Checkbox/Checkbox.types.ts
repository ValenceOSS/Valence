import type { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import type { ComponentProps, ReactNode } from 'react';

type CheckboxProps = Omit<
  ComponentProps<typeof BaseCheckbox.Root>,
  'className' | 'children' | 'render'
> & {
  label?: ReactNode | undefined;
  description?: ReactNode | undefined;
  hideLabel?: boolean | undefined;
  size?: 'sm' | 'md' | 'lg' | undefined;
  look?: 'plain' | 'card' | undefined;
  className?: string | undefined;
};

type CheckboxGroupProps = {
  label?: ReactNode | undefined;
  description?: ReactNode | undefined;
  value?: string[] | undefined;
  defaultValue?: string[] | undefined;
  onValueChange?: (value: string[]) => void;
  allValues?: string[] | undefined;
  disabled?: boolean | undefined;
  look?: 'stack' | 'grid' | undefined;
  className?: string | undefined;
  children?: ReactNode | undefined;
};

export type { CheckboxGroupProps, CheckboxProps };
