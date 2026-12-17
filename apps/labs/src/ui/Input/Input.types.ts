import type { ComponentProps, ReactNode } from 'react';
import type { Input as BaseInput } from '@base-ui/react/input';
import type { Glyph } from '../Glyph';

type InputLook = {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'rounded' | 'pill';
  look?: 'box' | 'bare' | 'inset';
  shadow?: boolean;
  allow?: RegExp;
  fit?: boolean;
  icon?: Glyph;
  unit?: string;
  end?: ReactNode;
  code?: boolean;
  className?: string;
};

type InputProps = InputLook & Omit<ComponentProps<typeof BaseInput>, 'size' | 'className' | 'render'>;

type TextAreaProps = Omit<InputLook, 'shape' | 'icon' | 'unit' | 'end' | 'look' | 'allow' | 'fit'> & {
  rows?: number;
  grow?: boolean;
} & Omit<ComponentProps<'textarea'>, 'className' | 'rows'>;

export type { InputLook, InputProps, TextAreaProps };
