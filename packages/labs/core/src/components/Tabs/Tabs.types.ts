import type { ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type TabsProps = {
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  children: ReactNode;
  className?: string | undefined;
};

type TabListProps = {
  label: string;
  look?: 'segmented' | 'underline' | 'plain' | undefined;
  size?: 'xs' | 'sm' | 'md' | undefined;
  fill?: boolean | undefined;
  children: ReactNode;
  className?: string | undefined;
};

type TabProps = {
  value: string;
  icon?: Glyph | undefined;
  activeIcon?: Glyph | undefined;
  disabled?: boolean | undefined;
  children?: ReactNode | undefined;
  label?: string | undefined;
};

type TabPanelProps = {
  value: string;
  keepMounted?: boolean | undefined;
  still?: boolean | undefined;
  children: ReactNode;
  className?: string | undefined;
};

export type { TabListProps, TabPanelProps, TabProps, TabsProps };

type TabNavChoices = {
  label: string;
  options: readonly {
    value: string;
    label: string;
    group?: string | undefined;
    face?: ReactNode | undefined;
    nested?: boolean | undefined;
  }[];
  value: string;
  onValueChange: (value: string) => void;
};

type TabNavMenu = {
  label: string;
  items: readonly {
    value: string;
    label: string;
    href: string;
    icon?: Glyph | undefined;
    badge?: ReactNode | undefined;
  }[];
  value?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
};

type TabNavItem = {
  value: string;
  label: string;
  href: string;
  choices?: TabNavChoices | undefined;
  menu?: TabNavMenu | undefined;
  badge?: ReactNode | undefined;
  icon?: Glyph | undefined;
  activeIcon?: Glyph | undefined;
};

type TabNavProps = {
  label: string;
  items: readonly TabNavItem[];
  value: string;
  onNavigate?: ((value: string) => void) | undefined;
  look?: 'capsule' | 'bar' | undefined;
  shape?: 'rounded' | 'pill' | undefined;
  defaultMenu?: string | undefined;
  className?: string | undefined;
};

export type { TabNavChoices, TabNavItem, TabNavMenu, TabNavProps };
