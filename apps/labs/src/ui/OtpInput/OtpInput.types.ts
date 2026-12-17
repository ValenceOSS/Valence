import type { Input as BaseInput } from '@base-ui/react/input';
import type { ComponentProps } from 'react';

type OtpInputProps = Omit<ComponentProps<typeof BaseInput>, 'value' | 'defaultValue' | 'onValueChange' | 'size' | 'type' | 'maxLength' | 'minLength' | 'className'> & {
  length?: number;
  grow?: { min: number; max: number };
  kind?: 'numeric' | 'alphanumeric';
  mask?: boolean;
  groupSize?: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onComplete?: (value: string) => void;
  className?: string;
};

export type { OtpInputProps };
