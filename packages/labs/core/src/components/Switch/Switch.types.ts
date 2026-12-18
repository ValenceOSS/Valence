import type { Switch as BaseSwitch } from '@base-ui/react/switch';
import type { ComponentProps, ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type SwitchProps = Omit<
  ComponentProps<typeof BaseSwitch.Root>,
  'className' | 'children' | 'render'
> & {
  label?: ReactNode | undefined;
  description?: ReactNode | undefined;
  hideLabel?: boolean | undefined;
  icon?: Glyph | undefined;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | undefined;
  look?: 'plain' | 'row' | undefined;
  tone?: 'page' | 'overlay' | undefined;
  className?: string | undefined;
};

export type { SwitchProps };
