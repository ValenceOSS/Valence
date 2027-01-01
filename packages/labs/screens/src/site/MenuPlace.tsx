import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { cn } from "@ValenceLabs/core/functions/cn";
import { NavLink } from "@ValenceLabs/screens/site/NavLink";
import { t } from "@ValenceI18n/t";
import type { MenuPlaceProps } from "@ValenceLabs/screens/site/MenuPlace.types";

/**
 * One place in the narrow menu: its icon and its name on a single line, short enough for two to sit
 * side by side on a phone.
 *
 * @param place - The place, and which site it is on.
 * @param here - Which site the bar is on.
 * @param InSiteLink - How that site links to one of its own pages.
 * @param isOpenNow - Whether it is the page being read, which it is then shaded to show.
 * @param onChoose - Called once it is chosen, so the menu can close.
 */
const MenuPlace = ({ place, here, InSiteLink, isOpenNow, onChoose }: MenuPlaceProps) => (
  <NavLink
    target={place}
    here={here}
    InSiteLink={InSiteLink}
    onClick={onChoose}
    className={cn(
      "flex min-h-11 items-center gap-2.5 rounded-tile px-2.5 text-[0.9375rem] font-medium leading-tight text-text no-underline transition-colors duration-150 ease-out active:bg-wash pointer-fine:hover:bg-wash focus-visible:[outline:var(--focus-ring)]",
      isOpenNow ? "bg-wash" : undefined,
    )}
  >
    <Icon of={place.icon} size={18} tone="muted" className="shrink-0" />
    <span className="min-w-0">{t(place.label)}</span>
  </NavLink>
);

MenuPlace.displayName = "MenuPlace";

export { MenuPlace };
