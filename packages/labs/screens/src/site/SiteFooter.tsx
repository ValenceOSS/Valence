import { useReducedMotionConfig } from "motion/react";
import { ArrowUp as ArrowUpIcon } from "@keyline-icons/react/fill";
import { DISCORD_URL } from "@ValenceCore/project/DISCORD_URL";
import { VALENCE_REPOSITORY_URL } from "@ValenceCore/project/VALENCE_REPOSITORY_URL";
import { t } from "@ValenceI18n/t";
import { brandIcon } from "@ValenceLabs/core/components/BrandGlyph/brandIcon";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { StackingMark } from "@ValenceLabs/core/components/StackingMark/StackingMark";
import { thePageScroller } from "@ValenceLabs/core/functions/thePageScroller";
import { FOOTER_GROUPS } from "@ValenceLabs/screens/site/FOOTER_GROUPS";
import { NavLink } from "@ValenceLabs/screens/site/NavLink";
import type { FooterLink, SiteFooterProps } from "@ValenceLabs/screens/site/SiteFooter.types";

const LINK =
  "text-[0.9375rem] font-normal text-text/60 no-underline transition-colors duration-150 hover:text-text";

const SMALL_LINK = "whitespace-nowrap text-sm text-text/60 no-underline hover:text-text";

const GITHUB = brandIcon("github", 18);

const DISCORD = brandIcon("discord", 18);

const YEAR = new Date().getFullYear();

/**
 * The close of every page on Valence's sites: a band the full width of the page with what Valence
 * is, its source and its Discord, every way on to this site and its sister sites beside them, and
 * past Valence's mark and a hairline the small print with a way back to the top. On a phone the
 * groups of links run down two columns of even height, and the way back to the top sits beside the
 * mark. The two icons show only on a wide page, since the links name the same places. A page on the site being read opens through that site's own link; anywhere else is an ordinary address.
 *
 * @param here - Which site the footer is on.
 * @param InSiteLink - How that site links to one of its own pages.
 */
const SiteFooter = ({ here, InSiteLink }: SiteFooterProps) => {
  const isStill = useReducedMotionConfig() === true;

  const linkTo = (link: FooterLink) =>
    "href" in link ? (
      <Link href={link.href} look="bare" className={LINK}>
        {t(link.label)}
      </Link>
    ) : (
      <NavLink target={link} here={here} InSiteLink={InSiteLink} className={LINK}>
        {t(link.label)}
      </NavLink>
    );

  return (
    <footer className="bg-[var(--home-back)]">
      <div className="border-t border-border bg-[var(--home-card)] px-6 sm:px-8">
        <div className="grid gap-10 py-8 lg:gap-12 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div className="flex flex-col gap-5">
            <p className="max-w-xs text-pretty text-[0.9375rem] leading-relaxed text-text/60">
              {t("ui.siteFooter.whatValenceIs")}
            </p>
            <div className="-ms-2 flex items-center gap-1 max-lg:hidden">
              <Button
                variant="ghost"
                icon={GITHUB}
                label={t("ui.siteFooter.viewTheSourceOnGitHub")}
                className="opacity-60 transition-opacity hover:opacity-100"
                onClick={() => {
                  window.open(VALENCE_REPOSITORY_URL, "_blank", "noopener,noreferrer");
                }}
              />
              <Button
                variant="ghost"
                icon={DISCORD}
                label={t("ui.siteFooter.joinTheDiscord")}
                className="opacity-60 transition-opacity hover:opacity-100"
                onClick={() => {
                  window.open(DISCORD_URL, "_blank", "noopener,noreferrer");
                }}
              />
            </div>
          </div>

          <div className="columns-2 gap-6 sm:grid sm:grid-cols-4 lg:contents">
            {FOOTER_GROUPS.map((group) => (
              <nav
                key={group.title}
                aria-label={t(group.title)}
                className="flex break-inside-avoid flex-col gap-4 max-sm:not-last:mb-9 lg:items-end lg:text-end"
              >
                <p className="font-mono text-xs uppercase tracking-[0.08em] text-text/45">
                  {t(group.title)}
                </p>
                <ul className="flex flex-col gap-3 lg:items-end">
                  {group.links.map((link) => (
                    <li key={link.label}>{linkTo(link)}</li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="relative">
          <StackingMark className="mb-4 h-7 text-text/60" />

          <div className="flex flex-col border-t border-border/60 py-6 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <p className="text-sm text-text/60">
              <span className="max-sm:mb-1.5 max-sm:block">
                {t("ui.siteFooter.copyright", { year: YEAR.toString() })}
              </span>
              <span aria-hidden className="mx-2 text-text/25 max-sm:hidden">
                |
              </span>
              <NavLink
                target={{ site: "landing", path: "/privacy" }}
                here={here}
                InSiteLink={InSiteLink}
                className={SMALL_LINK}
              >
                {t("ui.siteFooter.privacyPolicy")}
              </NavLink>
              <span aria-hidden className="mx-2 text-text/25">
                |
              </span>
              <NavLink
                target={{ site: "landing", path: "/terms" }}
                here={here}
                InSiteLink={InSiteLink}
                className={SMALL_LINK}
              >
                {t("ui.siteFooter.termsOfService")}
              </NavLink>
            </p>
            <Button
              variant="secondary"
              className="w-fit opacity-60 max-sm:absolute max-sm:end-0 max-sm:-top-1 transition-opacity hover:opacity-100"
              onClick={() => {
                (thePageScroller() ?? window).scrollTo({
                  top: 0,
                  behavior: isStill ? "auto" : "smooth",
                });
              }}
            >
              {t("ui.backToTop.backToTop")}
              <Icon of={ArrowUpIcon} size={16} />
            </Button>
          </div>
        </div>
      </div>
    </footer>
  );
};

SiteFooter.displayName = "SiteFooter";

export { SiteFooter };
