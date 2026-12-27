import type { ReactNode } from 'react';

type ToggleGroupLook = {
  label: string;
  look?: 'segmented' | 'tools' | undefined;
  size?: 'xs' | 'sm' | 'md' | undefined;
  fill?: boolean | undefined;
  tone?: 'card' | undefined;
  shape?: 'rounded' | 'pill' | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
  children: ReactNode;
};

type SingleToggleGroupProps = ToggleGroupLook & {
  multiple?: false | undefined;
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
};

type MultipleToggleGroupProps = ToggleGroupLook & {
  multiple: true;
  value?: readonly string[] | undefined;
  defaultValue?: readonly string[] | undefined;
  onValueChange?: ((value: string[]) => void) | undefined;
};

type ToggleGroupProps = SingleToggleGroupProps | MultipleToggleGroupProps;

type ToggleGroupSetting = { look: 'segmented' | 'tools'; size: 'xs' | 'sm' | 'md' };

export type {
  MultipleToggleGroupProps,
  SingleToggleGroupProps,
  ToggleGroupLook,
  ToggleGroupProps,
  ToggleGroupSetting,
};
