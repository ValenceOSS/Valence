import type { ComponentProps, ReactNode } from 'react';
import type { Glyph } from '../Glyph';

type ToggleProps = Omit<ComponentProps<'button'>, 'children' | 'disabled' | 'value' | 'defaultValue' | 'onChange' | 'className'> & {
  value?: string;
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  icon?: Glyph;
  pressedIcon?: Glyph;
  label?: string;
  variant?: 'ghost' | 'secondary' | 'outline';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'rounded' | 'pill';
  disabled?: boolean;
  children?: ReactNode;
  className?: string;
};

export type { ToggleProps };
