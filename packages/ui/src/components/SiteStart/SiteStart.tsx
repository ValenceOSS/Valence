import { say } from '@ValenceI18n/say';
import { buttonStyles } from '@ValenceUI/Button/buttonStyles';
import { cn } from '@ValenceUI/cn';
import { DocsGlyph } from '@ValenceUI/DocsGlyph';
import { DownloadGlyph } from '@ValenceUI/DownloadGlyph';
import { DotField } from '@ValenceUI/DotField';
import { NavLink } from '@ValenceUI/SiteNav/NavLink';
import type { SiteStartProps } from './SiteStart.types';

const ACTION = 'group gap-2 no-underline';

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
        {say('ui.siteStart.readyToGetStarted')}
      </h2>

      <div className="flex flex-col gap-6 lg:items-end lg:text-end">
        <p className="max-w-md text-pretty text-lg text-[color-mix(in_oklab,var(--home-ink)_70%,transparent)]">
          {say('ui.siteStart.freeToRunYourself')}
        </p>
        <div className="flex flex-wrap gap-3 lg:justify-end [--color-text:var(--home-ink)] [--surface-active:color-mix(in_oklab,var(--home-ink)_14%,transparent)] [--surface-hover:color-mix(in_oklab,var(--home-ink)_7%,transparent)] [--surface-line:color-mix(in_oklab,var(--home-ink)_16%,transparent)]">
          <NavLink
            target={{ site: 'landing', path: '/downloads' }}
            here={here}
            InSiteLink={InSiteLink}
            className={cn(buttonStyles({ variant: 'confirm', size: 'lg' }), ACTION)}
          >
            <DownloadGlyph />
            {say('ui.siteStart.download')}
          </NavLink>
          <NavLink
            target={{ site: 'docs', path: '/' }}
            here={here}
            InSiteLink={InSiteLink}
            className={cn(buttonStyles({ variant: 'secondary', size: 'lg' }), ACTION)}
          >
            <DocsGlyph />
            {say('ui.siteStart.docs')}
          </NavLink>
        </div>
      </div>
    </div>
  </section>
);

SiteStart.displayName = 'SiteStart';

export { SiteStart };
