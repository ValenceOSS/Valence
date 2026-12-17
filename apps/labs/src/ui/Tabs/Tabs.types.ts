import type { ReactNode } from 'react';
import type { Glyph } from '../Glyph';

type TabsProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  children: ReactNode;
  className?: string;
};

type TabListProps = {
  label: string;
  look?: 'segmented' | 'underline' | 'plain';
  size?: 'xs' | 'sm' | 'md';
  fill?: boolean;
  children: ReactNode;
  className?: string;
};

type TabProps = {
  value: string;
  icon?: Glyph;
  activeIcon?: Glyph;
  disabled?: boolean;
  children?: ReactNode;
  label?: string;
};

type TabPanelProps = {
  value: string;
  keepMounted?: boolean;
  still?: boolean;
  children: ReactNode;
  className?: string;
};

export type { TabListProps, TabPanelProps, TabProps, TabsProps };

type TabNavChoices = {
  label: string;
  options: readonly { value: string; label: string; group?: string }[];
  value: string;
  onValueChange: (value: string) => void;
};

type TabNavMenu = {
  label: string;
  items: readonly { value: string; label: string; href: string; icon?: Glyph; badge?: ReactNode }[];
  value?: string;
  onValueChange?: (value: string) => void;
};

type TabNavItem = {
  value: string;
  label: string;
  href: string;
  choices?: TabNavChoices;
  menu?: TabNavMenu;
  badge?: ReactNode;
  icon?: Glyph;
  activeIcon?: Glyph;
};

type TabNavProps = {
  label: string;
  items: readonly TabNavItem[];
  value: string;
  onNavigate?: (value: string) => void;
  look?: 'capsule' | 'bar';
  defaultMenu?: string;
  className?: string;
};

export type { TabNavChoices, TabNavItem, TabNavMenu, TabNavProps };
