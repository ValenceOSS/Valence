import type { ComponentProps, ReactNode } from 'react';
import type { Input as BaseInput } from '@base-ui/react/input';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type InputLook = {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | undefined;
  shape?: 'rounded' | 'pill' | undefined;
  look?: 'box' | 'bare' | 'inset' | undefined;
  shadow?: boolean | undefined;
  allow?: RegExp | undefined;
  fit?: boolean | undefined;
  icon?: Glyph | undefined;
  unit?: string | undefined;
  end?: ReactNode | undefined;
  code?: boolean | undefined;
  className?: string | undefined;
};

type InputProps = InputLook &
  Omit<ComponentProps<typeof BaseInput>, 'size' | 'className' | 'render'>;

export type { InputLook, InputProps };
