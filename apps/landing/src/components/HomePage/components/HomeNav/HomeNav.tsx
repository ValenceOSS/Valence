import { readStarCount } from "@ValenceCore/project/readStarCount";
import { SiteNav } from "@ValenceUI/SiteNav";
import { HomeReleaseStrip } from "@ValenceLanding/components/HomePage/components/HomeReleaseStrip/HomeReleaseStrip";
import { LandingLink } from "@ValenceLanding/components/LandingLink/LandingLink";
import repository from "virtual:github-stars";
import type { HomeNavProps } from "@ValenceLanding/components/HomePage/components/HomeNav/HomeNav.types";

const STAR_COUNT = readStarCount(repository);

/**
 * The shared bar every Valence site carries, as getvalence.app draws it: through its own links,
 * with how many people have starred the project and the strip naming the newest release on top.
 *
 * @param isShown - Whether it has faded in.
 */
const HomeNav = ({ isShown }: HomeNavProps) => (
  <SiteNav
    here="landing"
    InSiteLink={LandingLink}
    starCount={STAR_COUNT}
    banner={<HomeReleaseStrip />}
    isShown={isShown}
  />
);

HomeNav.displayName = "HomeNav";

export { HomeNav };
