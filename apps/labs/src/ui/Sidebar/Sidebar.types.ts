import type { ReactNode, RefObject } from 'react';
import type { Glyph } from '../Glyph';

type SidebarItemData = {
  value: string;
  label: string;
  href?: string;
  icon: Glyph;
  activeIcon?: Glyph;
  count?: number;
  urgent?: boolean;
  tone?: 'error';
};

type SidebarGroupData = {
  id: string;
  label?: string;
  foldable?: boolean;
  defaultOpen?: boolean;
  items: readonly SidebarItemData[];
};

type SidebarState = 'open' | 'rail' | 'hidden';

type SidebarProps = {
  label: string;
  groups: readonly SidebarGroupData[];
  value: string;
  onNavigate: (value: string) => void;
  state?: SidebarState;
  onStateChange?: (state: SidebarState) => void;
  look?: 'flush' | 'floating';
  layout?: 'list' | 'cards';
  placement?: 'side' | 'top';
  header?: ReactNode;
  footer?: ReactNode;
  className?: string;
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
  solid?: boolean;
  tracked?: boolean;
  washRef: RefObject<HTMLSpanElement | null>;
  tickRef: RefObject<HTMLSpanElement | null>;
  onNavigate: (value: string) => void;
  onPoint: (value: string) => void;
};

export type { SidebarGroupData, SidebarGroupProps, SidebarItemData, SidebarItemProps, SidebarProps, SidebarState };
