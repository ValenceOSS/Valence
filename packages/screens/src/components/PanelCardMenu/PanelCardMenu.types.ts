import type { MenuGroup } from '@ValenceScreens/components/GroupedMenu/GroupedMenu.types';

type PanelCardMenuProps = {
  label: string;
  groups: MenuGroup[];
  size?: 'xs' | 'sm' | undefined;
};

export type { PanelCardMenuProps };
