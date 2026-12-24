import { Menu } from '@base-ui/react/menu';
import type { ReactNode } from 'react';

/**
 * One tile of a menu's row of them. The one in force stands lit, a little larger; one pointed at
 * or moved to takes that over, handing it back once nothing is.
 *
 * @param face - The picture, filling a circle.
 * @param children - The name under it.
 * @param current - Whether it is the one in force, read out as the current one.
 * @param onClick - Told when it is chosen.
 * @param disabled - Whether it cannot be chosen.
 */
const DropdownTile = ({
  face,
  children,
  current = false,
  onClick,
  disabled,
}: {
  face: ReactNode;
  children: ReactNode;
  current?: boolean | undefined;
  onClick?: (() => void) | undefined;
  disabled?: boolean | undefined;
}) => (
  <Menu.Item
    data-own-highlight=""
    data-current={current || undefined}
    aria-current={current ? 'true' : undefined}
    disabled={disabled ?? false}
    onClick={onClick}
    className="group/tile flex min-w-0 cursor-pointer snap-start flex-col items-center gap-2 px-1 py-2 text-muted [outline:0] transition-[color] duration-150 select-none data-disabled:cursor-not-allowed data-disabled:opacity-45 data-highlighted:text-text [.dd-tiles:not(:has([data-highlighted]))_&[data-current]]:text-text"
  >
    <span className="flex size-[52px] scale-90 items-center justify-center rounded-full bg-wash p-[3px] transition-[scale,background-color] duration-200 ease-(--out-ease) group-data-highlighted/tile:scale-100 group-data-highlighted/tile:bg-text motion-reduce:transition-[background-color] [.dd-tiles:not(:has([data-highlighted]))_[data-current]_&]:scale-100 [.dd-tiles:not(:has([data-highlighted]))_[data-current]_&]:bg-text">
      {face}
    </span>
    <span className="w-full truncate pb-px text-center text-[13px] leading-none font-medium">
      {children}
    </span>
  </Menu.Item>
);
DropdownTile.displayName = 'DropdownTile';

export { DropdownTile };
