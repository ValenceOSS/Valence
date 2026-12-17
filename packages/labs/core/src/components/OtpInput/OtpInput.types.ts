import type { Input as BaseInput } from '@base-ui/react/input';
import type { ComponentProps } from 'react';

type OtpInputProps = Omit<
  ComponentProps<typeof BaseInput>,
  | 'value'
  | 'defaultValue'
  | 'onValueChange'
  | 'size'
  | 'type'
  | 'maxLength'
  | 'minLength'
  | 'className'
> & {
  length?: number | undefined;
  grow?: { min: number; max: number };
  kind?: 'numeric' | 'alphanumeric' | undefined;
  mask?: boolean | undefined;
  groupSize?: number | undefined;
  size?: 'sm' | 'md' | 'lg' | 'xl' | undefined;
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  onComplete?: ((value: string) => void) | undefined;
  className?: string | undefined;
};

export type { OtpInputProps };
