import { useReducedMotionConfig } from 'motion/react';
import { ArrowUp as ArrowUpIcon } from '@keyline-icons/react/fill';
import { DISCORD_URL } from '@ValenceCore/project/DISCORD_URL';
import { VALENCE_REPOSITORY_URL } from '@ValenceCore/project/VALENCE_REPOSITORY_URL';
import { say } from '@ValenceI18n/say';
import { BrandGlyph } from '@ValenceUI/BrandGlyph';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { Link } from '@ValenceUI/Link';
import { StackingMark } from '@ValenceUI/StackingMark';
import { thePageScroller } from '@ValenceUI/thePageScroller';
import { FOOTER_GROUPS } from '@ValenceUI/SiteFooter/FOOTER_GROUPS';
import { NavLink } from '@ValenceUI/SiteNav/NavLink';
import type { FooterLink, SiteFooterProps } from './SiteFooter.types';

const LINK =
  'text-[0.9375rem] font-normal text-text/60 no-underline transition-colors duration-[var(--duration-fast)] hover:text-text focus-visible:focus-ring';

const SMALL_LINK = 'text-sm text-text/60 no-underline hover:text-text';

const YEAR = new Date().getFullYear();

/**
 * The close of every page on Valence's sites: a band the full width of the page with what Valence
 * is, its source and its Discord, every way on to this site and its sister sites beside them, and
 * past Valence's mark and a hairline the small print with a way back to the top. A page on the site
 * being read opens through that site's own link; anywhere else is an ordinary address.
 *
 * @param here - Which site the footer is on.
 * @param InSiteLink - How that site links to one of its own pages.
 */
const SiteFooter = ({ here, InSiteLink }: SiteFooterProps) => {
  const isStill = useReducedMotionConfig() === true;

  const linkTo = (link: FooterLink) =>
    'href' in link ? (
      <Link href={link.href} look="bare" className={LINK}>
        {say(link.label)}
      </Link>
    ) : (
      <NavLink target={link} here={here} InSiteLink={InSiteLink} className={LINK}>
        {say(link.label)}
      </NavLink>
    );

  return (
    <footer className="bg-[var(--home-back)]">
      <div className="border-t border-border bg-[var(--home-card)] px-6 sm:px-8">
        <div className="grid gap-12 py-6 sm:py-8 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div className="flex flex-col gap-5">
            <p className="max-w-xs text-pretty text-[0.9375rem] leading-relaxed text-text/60">
              {say('ui.siteFooter.whatValenceIs')}
            </p>
            <div className="-ms-2 flex items-center gap-1">
              <Button
                variant="ghost"
                size="lg"
                isIconOnly
                label={say('ui.siteFooter.viewTheSourceOnGitHub')}
                className="size-9 opacity-60 transition-opacity hover:opacity-100"
                onClick={() => {
                  window.open(VALENCE_REPOSITORY_URL, '_blank', 'noopener,noreferrer');
                }}
              >
                <BrandGlyph of="github" size={18} />
              </Button>
              <Button
                variant="ghost"
                size="lg"
                isIconOnly
                label={say('ui.siteFooter.joinTheDiscord')}
                className="size-9 opacity-60 transition-opacity hover:opacity-100"
                onClick={() => {
                  window.open(DISCORD_URL, '_blank', 'noopener,noreferrer');
                }}
              >
                <BrandGlyph of="discord" size={18} />
              </Button>
            </div>
          </div>

          {FOOTER_GROUPS.map((group) => (
            <nav
              key={group.title}
              aria-label={say(group.title)}
              className="flex flex-col gap-4 lg:items-end lg:text-end"
            >
              <p className="font-mono text-xs uppercase tracking-[0.08em] text-text/45">
                {say(group.title)}
              </p>
              <ul className="flex flex-col gap-3 lg:items-end">
                {group.links.map((link) => (
                  <li key={link.label}>{linkTo(link)}</li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <StackingMark className="mb-4 h-7 text-text/60" />

        <div className="flex flex-col gap-3 border-t border-border/60 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-text/60">
            {say('ui.siteFooter.copyright', { year: YEAR.toString() })}
            <span aria-hidden className="mx-2 text-text/25">
              |
            </span>
            <NavLink
              target={{ site: 'landing', path: '/privacy' }}
              here={here}
              InSiteLink={InSiteLink}
              className={SMALL_LINK}
            >
              {say('ui.siteFooter.privacyPolicy')}
            </NavLink>
            <span aria-hidden className="mx-2 text-text/25">
              |
            </span>
            <NavLink
              target={{ site: 'landing', path: '/terms' }}
              here={here}
              InSiteLink={InSiteLink}
              className={SMALL_LINK}
            >
              {say('ui.siteFooter.termsOfService')}
            </NavLink>
          </p>
          <Button
            variant="secondary"
            size="lg"
            className="w-fit opacity-60 transition-opacity hover:opacity-100"
            onClick={() => {
              (thePageScroller() ?? window).scrollTo({
                top: 0,
                behavior: isStill ? 'auto' : 'smooth',
              });
            }}
          >
            {say('ui.backToTop.backToTop')}
            <Icon of={ArrowUpIcon} size={16} />
          </Button>
        </div>
      </div>
    </footer>
  );
};

SiteFooter.displayName = 'SiteFooter';

export { SiteFooter };
