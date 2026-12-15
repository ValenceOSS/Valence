import type { ReactNode } from 'react';
import type { IconGlyph } from '@ValenceUI/Icon.types';
import type { SidebarGroupData } from '@ValenceUI/Sidebar.types';

type AccountWindowAction = {
  id: string;
  label: string;
  icon: IconGlyph;
  isDestructive?: boolean;
  onChoose: () => void;
};

type AccountWindowProps = {
  label: string;
  isOpen: boolean;
  onClose: () => void;
  colour: string | null;
  lead: ReactNode;
  groups: readonly SidebarGroupData[];
  actions?: readonly AccountWindowAction[];
  showing: string;
  startsOnTheList: boolean;
  onShow: (page: string) => void;
  footer?: ReactNode;
  title: string;
  fills?: boolean;
  detail: string | null;
  children: ReactNode;
};

export type { AccountWindowAction, AccountWindowProps };
