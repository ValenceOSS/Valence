import type { ReactNode } from 'react';

type RadioLook = 'plain' | 'rows' | 'tiles' | 'swatches';

type RadioGroupProps = {
  label?: ReactNode;
  description?: ReactNode;
  hideLabel?: boolean;
  look?: RadioLook;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  children?: ReactNode;
};

type RadioProps = {
  value: string;
  label: string;
  description?: ReactNode;
  aside?: ReactNode;
  picture?: ReactNode;
  colour?: string;
  disabled?: boolean;
};

export type { RadioGroupProps, RadioLook, RadioProps };
