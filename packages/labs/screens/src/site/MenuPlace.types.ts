import type { ComponentType } from "react";
import type { ValenceSite } from "@ValenceCore/project/ValenceSite";
import type { InSiteLinkProps } from "@ValenceLabs/screens/site/SiteFooter.types";
import type { NavItem, NavTarget } from "@ValenceLabs/screens/site/SiteNav.types";

type MenuPlaceProps = {
  place: Pick<NavItem, "icon" | "label"> & NavTarget;
  here: ValenceSite;
  InSiteLink: ComponentType<InSiteLinkProps>;
  isOpenNow: boolean;
  onChoose: () => void;
};

export type { MenuPlaceProps };
