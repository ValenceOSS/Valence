import type { ReactNode, RefObject } from 'react';
import type { BrandMarkName } from '@ValenceLabs/core/components/BrandGlyph/BrandGlyph.types';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type SidebarItemData = {
  value: string;
  label: string;
  href?: string | undefined;
  icon: Glyph;
  activeIcon?: Glyph | undefined;
  brand?: BrandMarkName | undefined;
  count?: number | undefined;
  urgent?: boolean | undefined;
  tone?: 'error' | undefined;
};

type SidebarGroupData = {
  id: string;
  label?: string | undefined;
  foldable?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  items: readonly SidebarItemData[];
};

type SidebarState = 'open' | 'rail' | 'hidden';

type SidebarProps = {
  label: string;
  groups: readonly SidebarGroupData[];
  value: string;
  onNavigate: (value: string) => void;
  state?: SidebarState | undefined;
  onStateChange?: ((state: SidebarState) => void) | undefined;
  look?: 'flush' | 'floating' | undefined;
  layout?: 'list' | 'cards' | undefined;
  placement?: 'side' | 'top' | undefined;
  header?: ReactNode | undefined;
  lead?: ReactNode | undefined;
  footer?: ReactNode | undefined;
  className?: string | undefined;
};

type SidebarGroupProps = SidebarGroupData & {
  value: string;
  lit: string;
  rail: boolean;
  cards: boolean;
  washRef: RefObject<HTMLSpanElement | null>;
  tickRef: RefObject<HTMLSpanElement | null>;
  onNavigate: (value: string) => void;
  onPoint: (value: string) => void;
};

type SidebarItemProps = SidebarItemData & {
  current: boolean;
  lit: boolean;
  rail: boolean;
  solid?: boolean | undefined;
  tracked?: boolean | undefined;
  washRef: RefObject<HTMLSpanElement | null>;
  tickRef: RefObject<HTMLSpanElement | null>;
  onNavigate: (value: string) => void;
  onPoint: (value: string) => void;
};

export type {
  SidebarGroupData,
  SidebarGroupProps,
  SidebarItemData,
  SidebarItemProps,
  SidebarProps,
  SidebarState,
};
