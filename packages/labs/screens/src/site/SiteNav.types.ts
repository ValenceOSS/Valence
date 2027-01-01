import type { ComponentType, ReactNode } from "react";
import type { ValenceSite } from "@ValenceCore/project/ValenceSite";
import type { StringKey } from "@ValenceI18n/StringKey";
import type { IconGlyph } from "@ValenceLabs/core/components/Icon/Icon.types";
import type { InSiteLinkProps } from "@ValenceLabs/screens/site/SiteFooter.types";

type NavTarget = { site: ValenceSite; path: string } | { href: string };

type NavItem = {
  label: StringKey;
  detail: StringKey;
  icon: IconGlyph;
} & NavTarget;

type NavGroup = {
  id: string;
  label: StringKey;
  eyebrow: StringKey;
  blurb: StringKey;
  items: readonly NavItem[];
};

type SiteNavProps = {
  here: ValenceSite;
  pathname?: string;
  InSiteLink: ComponentType<InSiteLinkProps>;
  starCount: number | null;
  banner?: ReactNode;
  tools?: ReactNode;
  isShown?: boolean;
  hasSpacer?: boolean;
  isOverHero?: boolean;
};

export type { NavGroup, NavItem, NavTarget, SiteNavProps };
