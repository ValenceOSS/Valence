import type { Switch as BaseSwitch } from '@base-ui/react/switch';
import type { ComponentProps, ReactNode } from 'react';
import type { Glyph } from '../Glyph';

type SwitchProps = Omit<ComponentProps<typeof BaseSwitch.Root>, 'className' | 'children' | 'render'> & {
  label?: ReactNode;
  description?: ReactNode;
  hideLabel?: boolean;
  icon?: Glyph;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  look?: 'plain' | 'row';
  tone?: 'page' | 'overlay';
  className?: string;
};

export type { SwitchProps };
