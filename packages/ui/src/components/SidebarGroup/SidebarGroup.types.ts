import type { CSSProperties } from 'react';
import type { IconGlyph } from '@ValenceUI/Icon.types';
import type { BrandMarkName } from '@ValenceUI/BrandGlyph.types';

type SidebarItem = {
  id: string;
  label: string;
  href?: string;
  icon: IconGlyph;
  activeIcon?: IconGlyph;
  brand?: BrandMarkName;
  count?: number;
  isUrgent?: boolean;
  isBusy?: boolean;
  isDestructive?: boolean;
};

type SidebarGroupProps = {
  label?: string;
  count?: number;
  items: readonly SidebarItem[];
  value: string;
  onSelect: (id: string) => void;
  markGroup: string;
  pointedAt: string | null;
  onPointAt: (id: string | null) => void;
  defaultIsOpen?: boolean;
  isFoldable?: boolean;
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  isCollapsed?: boolean;
  className?: string;
  style?: CSSProperties;
};

export type { SidebarGroupProps, SidebarItem };
