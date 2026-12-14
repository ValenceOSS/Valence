import { DISCORD_URL } from '@ValenceCore/project/DISCORD_URL';
import { SITE_ADDRESSES } from '@ValenceCore/project/SITE_ADDRESSES';
import { VALENCE_REPOSITORY_URL } from '@ValenceCore/project/VALENCE_REPOSITORY_URL';
import { useReducedMotionConfig } from 'motion/react';
import { ArrowUp as ArrowUpIcon } from '@keyline-icons/react/fill';
import { BrandGlyph } from '@ValenceUI/BrandGlyph';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { Link } from '@ValenceUI/Link';
import { Logo } from '@ValenceUI/Logo';
import { SectionCard } from '@ValenceUI/SectionCard';
import { DitheredWord } from './components/DitheredWord/DitheredWord';
import type { FooterLink, SiteFooterProps } from './SiteFooter.types';
import { FOOTER_GROUPS } from './FOOTER_GROUPS';
import { say } from '@ValenceI18n/say';
import { thePageScroller } from '@ValenceUI/thePageScroller';

const YEAR = new Date().getFullYear();

const HEADING = 'font-mono text-xs uppercase tracking-[0.08em] text-text-muted';

const LINK =
  'font-medium text-[0.9375rem] text-text-muted no-underline transition-colors hover:text-text';

/**
 * The close of every page on Valence's sites, and a generous one: what Valence is, the way to
 * everywhere else on this site and its sister sites, what it is built with, and its name drawn large
 * across the foot in a light that fades in from the sides and away to nothing, as a sign-off rather
 * than a link. A page on the site being read is reached through that site's own link, so it opens
 * without reloading; anywhere else is an ordinary address.
 *
 * @param here - Which site the footer is on.
 * @param InSiteLink - How that site links to one of its own pages.
 * @param logoSrc - A picture to show in place of the mark.
 */
const SiteFooter = ({ here, InSiteLink, logoSrc }: SiteFooterProps) => {
  const isStill = useReducedMotionConfig() === true;

  const linkTo = (link: FooterLink) => {
    if ('href' in link) {
      return (
        <Link href={link.href} className={LINK}>
          {say(link.label)}
        </Link>
      );
    }

    return link.site === here ? (
      <InSiteLink to={link.path} className={LINK}>
        {say(link.label)}
      </InSiteLink>
    ) : (
      <Link
        href={`${SITE_ADDRESSES[link.site]}${link.path === '/' ? '' : link.path}`}
        className={LINK}
      >
        {say(link.label)}
      </Link>
    );
  };

  return (
    <footer className="pb-2 sm:pb-3">
      <SectionCard>
        <div className="mx-auto grid max-w-7xl gap-12 px-5 pt-20 sm:px-10 lg:grid-cols-[1.4fr_repeat(4,1fr)] xl:max-w-[87rem]">
          <div className="flex flex-col gap-5">
            {logoSrc === undefined ? (
              <span className="flex items-baseline gap-[0.25em] text-3xl font-wordmark font-[800] tracking-[-0.045em] text-text">
                <Logo isCurrentColour className="h-[1cap]" />
                {say('common.valence')}
              </span>
            ) : (
              <span className="flex items-center gap-3">
                <img
                  src={logoSrc}
                  alt=""
                  className="size-[2.125rem] rounded-[0.5rem] shadow-[var(--shadow-raised)]"
                />
                <span className="text-3xl font-semibold tracking-tight text-text">
                  {say('common.valence')}
                </span>
              </span>
            )}

            <p className="max-w-xs text-[0.9375rem] leading-relaxed text-text-muted">
              {say('ui.siteFooter.whatValenceIs')}
            </p>

            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                isIconOnly
                label={say('ui.siteFooter.viewTheSourceOnGitHub')}
                onClick={() => {
                  window.open(VALENCE_REPOSITORY_URL, '_blank', 'noopener,noreferrer');
                }}
              >
                <BrandGlyph of="github" size={18} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                isIconOnly
                label={say('ui.siteFooter.joinTheDiscord')}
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
              key={say(group.title)}
              aria-label={say(group.title)}
              className="flex flex-col gap-4"
            >
              <p className={HEADING}>{say(group.title)}</p>

              <ul className="flex flex-col gap-3">
                {group.links.map((link) => (
                  <li key={say(link.label)}>{linkTo(link)}</li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mx-auto mt-16 max-w-7xl px-5 sm:px-10 xl:max-w-[87rem]">
          <div className="flex flex-col gap-4 border-t border-border/60 py-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2">
              <p className="font-mono text-xs text-text-muted">
                {say('ui.siteFooter.copyright', { year: YEAR.toString() })}
              </p>
              <p className="font-mono text-xs text-text-muted">
                {say('ui.siteFooter.madeWithBy')}{' '}
                <Link href="https://mscripps.uk" className="font-mono text-xs text-text-muted">
                  {say('ui.siteFooter.marques')}
                </Link>
              </p>
            </div>

            <Button
              variant="ghost"
              size="sm"
              className="font-mono text-xs"
              onClick={() => {
                (thePageScroller() ?? window).scrollTo({ top: 0, behavior: isStill ? 'auto' : 'smooth' });
              }}
            >
              {say('ui.backToTop.backToTop')}
              <Icon of={ArrowUpIcon} size={14} />
            </Button>
          </div>
        </div>

        <DitheredWord word={say('common.valence')} />
      </SectionCard>
    </footer>
  );
};

SiteFooter.displayName = 'SiteFooter';

export { SiteFooter };
