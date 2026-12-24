import type { ReactNode } from 'react';
import type { ButtonLook } from '@ValenceLabs/core/components/Button/Button.types';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type MenuChoice = {
  id: string;
  label: string;
  icon?: Glyph | undefined;
  detail?: string | undefined;
  isDestructive?: boolean | undefined;
  isCurrent?: boolean | undefined;
  isDisabled?: boolean | undefined;
  keepsOpen?: boolean | undefined;
  onChoose: () => void;
};

type MenuGroup = {
  name?: string | undefined;
  items: MenuChoice[];
};

type GroupedMenuProps = Omit<ButtonLook, 'disabled' | 'loading'> & {
  label: string;
  groups: MenuGroup[];
  icon?: Glyph | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
  disabled?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  children?: ReactNode | undefined;
  className?: string | undefined;
};

export type { GroupedMenuProps, MenuChoice, MenuGroup };
