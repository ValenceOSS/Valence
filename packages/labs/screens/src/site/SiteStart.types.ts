import type { ComponentType } from "react";
import type { ValenceSite } from "@ValenceCore/project/ValenceSite";
import type { InSiteLinkProps } from "@ValenceLabs/screens/site/SiteFooter.types";

type SiteStartProps = {
  here: ValenceSite;
  InSiteLink: ComponentType<InSiteLinkProps>;
};

export type { SiteStartProps };
