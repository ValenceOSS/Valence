import type { ActionMenuItem } from '@ValenceUI/ActionMenu.types';

type MenuTilesProps = {
  items: readonly ActionMenuItem[];
  onLeaveRows: () => void;
  className?: string;
};

export type { MenuTilesProps };
