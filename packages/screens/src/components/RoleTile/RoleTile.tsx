import {
  ShieldUser as ShieldUserFilledIcon,
  Users as UsersFilledIcon,
} from "@keyline-icons/react/fill";
import { IconTile } from "@ValenceScreens/components/IconTile/IconTile";
import type { RoleTileProps } from "@ValenceScreens/components/RoleTile/RoleTile.types";

/**
 * A role's mark wherever it is listed: a tile in its colour, wearing a shield for a role that holds
 * every permission and people for any other.
 *
 * @param color - Its colour, or null for none.
 * @param grantsEverything - Whether it holds every permission.
 */
const RoleTile = ({ color, grantsEverything }: RoleTileProps) => (
  <IconTile of={grantsEverything ? ShieldUserFilledIcon : UsersFilledIcon} colour={color} />
);

RoleTile.displayName = "RoleTile";

export { RoleTile };
