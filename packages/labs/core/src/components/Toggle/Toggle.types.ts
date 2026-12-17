import type { ComponentProps, ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type ToggleProps = Omit<
  ComponentProps<'button'>,
  'children' | 'disabled' | 'value' | 'defaultValue' | 'onChange' | 'className'
> & {
  value?: string | undefined;
  pressed?: boolean | undefined;
  defaultPressed?: boolean | undefined;
  onPressedChange?: ((pressed: boolean) => void) | undefined;
  icon?: Glyph | undefined;
  pressedIcon?: Glyph | undefined;
  label?: string | undefined;
  variant?: 'ghost' | 'secondary' | 'outline' | undefined;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | undefined;
  shape?: 'rounded' | 'pill' | undefined;
  disabled?: boolean | undefined;
  children?: ReactNode | undefined;
  className?: string | undefined;
};

export type { ToggleProps };
