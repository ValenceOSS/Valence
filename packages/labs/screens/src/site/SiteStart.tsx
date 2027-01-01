import { t } from "@ValenceI18n/t";
import { buttonStyles } from "@ValenceLabs/core/components/Button/buttonStyles";
import { cn } from "@ValenceLabs/core/functions/cn";
import { DocsGlyph } from "@ValenceLabs/core/components/DocsGlyph/DocsGlyph";
import { DownloadGlyph } from "@ValenceLabs/core/components/DownloadGlyph/DownloadGlyph";
import { DotField } from "@ValenceLabs/core/components/DotField/DotField";
import { NavLink } from "@ValenceLabs/screens/site/NavLink";
import { ON_PALE } from "@ValenceLabs/screens/site/ON_PALE";
import type { SiteStartProps } from "@ValenceLabs/screens/site/SiteStart.types";

const ACTION = "group no-underline";

/**
 * A short closing call above the footer of Valence's sites: a large question on the left, and on
 * the right a line saying Valence is free to run yourself with links to download it or read the
 * docs, each through the site's own link where it is on the site being read.
 *
 * @param here - Which site it is on.
 * @param InSiteLink - How that site links to one of its own pages.
 */
const SiteStart = ({ here, InSiteLink }: SiteStartProps) => (
  <section
    aria-labelledby="site-start"
    className="relative isolate overflow-hidden bg-[var(--home-light)] text-[var(--home-ink)]"
  >
    <DotField
      fadesFrom="topEnd"
      className="inset-y-0 end-0 -z-10 w-2/3 opacity-25 [--color-text:var(--home-ink)]"
    />
    <div className="grid items-center gap-8 p-6 sm:p-8 lg:grid-cols-2 lg:gap-16">
      <h2
        id="site-start"
        className="w-fit text-balance bg-gradient-to-br from-[color-mix(in_oklab,var(--color-accent)_70%,var(--home-ink))] to-[color-mix(in_oklab,var(--color-accent)_80%,white)] bg-clip-text pb-2 text-5xl font-semibold leading-[1.05] tracking-[-0.04em] text-transparent sm:text-6xl"
      >
        {t("ui.siteStart.readyToGetStarted")}
      </h2>

      <div className="flex flex-col gap-6 lg:items-end lg:text-end">
        <p className="max-w-md text-pretty text-lg text-[color-mix(in_oklab,var(--home-ink)_70%,transparent)]">
          {t("ui.siteStart.freeToRunYourself")}
        </p>
        <div className={cn(ON_PALE, "flex flex-wrap gap-3 lg:justify-end")}>
          <NavLink
            target={{ site: "landing", path: "/downloads" }}
            here={here}
            InSiteLink={InSiteLink}
            className={cn(buttonStyles({ variant: "primary" }), ACTION)}
          >
            <DownloadGlyph />
            {t("common.download")}
          </NavLink>
          <NavLink
            target={{ site: "docs", path: "/" }}
            here={here}
            InSiteLink={InSiteLink}
            className={cn(buttonStyles({ variant: "secondary" }), ACTION)}
          >
            <DocsGlyph />
            {t("ui.siteFooter.docs")}
          </NavLink>
        </div>
      </div>
    </div>
  </section>
);

SiteStart.displayName = "SiteStart";

export { SiteStart };
