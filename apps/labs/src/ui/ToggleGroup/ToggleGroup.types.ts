import type { ReactNode } from 'react';

type ToggleGroupLook = {
  label: string;
  look?: 'segmented' | 'tools';
  size?: 'xs' | 'sm' | 'md';
  fill?: boolean;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
};

type SingleToggleGroupProps = ToggleGroupLook & {
  multiple?: false;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};

type MultipleToggleGroupProps = ToggleGroupLook & {
  multiple: true;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
};

type ToggleGroupProps = SingleToggleGroupProps | MultipleToggleGroupProps;

export type { MultipleToggleGroupProps, SingleToggleGroupProps, ToggleGroupProps };
