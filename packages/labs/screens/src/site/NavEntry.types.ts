import type { ComponentType } from "react";
import type { ValenceSite } from "@ValenceCore/project/ValenceSite";
import type { InSiteLinkProps } from "@ValenceLabs/screens/site/SiteFooter.types";
import type { NavItem } from "@ValenceLabs/screens/site/SiteNav.types";

type NavEntryProps = {
  item: NavItem;
  here: ValenceSite;
  InSiteLink: ComponentType<InSiteLinkProps>;
  onChoose: () => void;
  onAim?: () => void;
};

export type { NavEntryProps };
