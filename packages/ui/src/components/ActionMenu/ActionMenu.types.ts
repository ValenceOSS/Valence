import type { ReactNode } from 'react';

type ActionMenuItem = {
  id: string;
  label: string;
  icon?: ReactNode;
  detail?: string;
  hint?: string;
  isDestructive?: boolean;
  isCurrent?: boolean;
  isDisabled?: boolean;
  keepsOpen?: boolean;
  onChoose: () => void;
};

type ActionMenuGroupLook = 'rows' | 'tiles';

type ActionMenuGroup = {
  name?: string;
  items: ActionMenuItem[];
  control?: ReactNode;
  look?: ActionMenuGroupLook;
};

type ActionMenuSize = 'sm' | 'md';

type ActionMenuLook =
  | 'plain'
  | 'face'
  | 'pill'
  | 'raised'
  | 'labelled'
  | 'segment'
  | 'overlay'
  | 'play';

type ActionMenuProps = {
  label: string;
  trigger?: ReactNode;
  groups: ActionMenuGroup[];
  align?: 'start' | 'center' | 'end';
  size?: ActionMenuSize;
  look?: ActionMenuLook;
  isDisabled?: boolean;
  areGroupsCards?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  className?: string;
};

export type {
  ActionMenuGroup,
  ActionMenuGroupLook,
  ActionMenuItem,
  ActionMenuLook,
  ActionMenuProps,
  ActionMenuSize,
};
