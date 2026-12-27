import type { ReactNode } from 'react';
import type { ProfileTheme } from '@ValenceContracts/schemas/ProfileLook';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import type { SidebarGroupData } from '@ValenceLabs/core/components/Sidebar/Sidebar.types';

type AccountWindowAction = {
  id: string;
  label: string;
  icon: Glyph;
  isDestructive?: boolean;
  onChoose: () => void;
};

type AccountWindowProps = {
  label: string;
  isOpen: boolean;
  onClose: () => void;
  colour: string | null;
  theme?: ProfileTheme | null | undefined;
  aside?: ReactNode | undefined;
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
