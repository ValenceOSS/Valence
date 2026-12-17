import type { ComponentProps, ReactNode } from 'react';
import type { Glyph } from '../Glyph';
import type { Hold } from './useHoldToConfirm';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'dashed' | 'ghost' | 'link' | 'plain' | 'success' | 'warning' | 'error' | 'info' | 'glass';

type ButtonLook = {
  variant?: ButtonVariant;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'rounded' | 'pill';
  shadow?: boolean;
  loading?: boolean;
  disabled?: boolean;
};

type ButtonProps = ButtonLook & {
  icon?: Glyph;
  label?: string;
  pressed?: boolean;
  morph?: boolean;
  tooltip?: boolean;
  shortcut?: string | readonly string[];
  progress?: number;
  progressLabel?: string;
  avatar?: { name: string; src?: string | null };
  count?: number;
  countMax?: number;
  countLabel?: string;
  swap?: ReactNode;
  hold?: Hold & { done?: ReactNode; hint?: string };
  children?: ReactNode;
} & Omit<ComponentProps<'button'>, 'children' | 'disabled'>;

export type { ButtonLook, ButtonProps, ButtonVariant };
