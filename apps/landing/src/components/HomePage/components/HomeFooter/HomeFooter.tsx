import { useReducedMotionConfig } from 'motion/react';
import { ArrowUp as ArrowUpIcon } from '@keyline-icons/react/fill';
import { DISCORD_URL } from '@ValenceCore/project/DISCORD_URL';
import { VALENCE_REPOSITORY_URL } from '@ValenceCore/project/VALENCE_REPOSITORY_URL';
import { say } from '@ValenceI18n/say';
import { BrandGlyph } from '@ValenceUI/BrandGlyph';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { Link } from '@ValenceUI/Link';
import { DitheredWord } from '@ValenceUI/SiteFooter/DitheredWord';
import { FOOTER_GROUPS } from '@ValenceUI/SiteFooter/FOOTER_GROUPS';
import { NavLink } from '@ValenceUI/SiteNav/NavLink';
import { thePageScroller } from '@ValenceUI/thePageScroller';
import { DotField } from '@ValenceLanding/components/HomePage/components/DotField/DotField';
import { LandingLink } from '@ValenceLanding/components/LandingLink/LandingLink';

const CARD = 'rounded-2xl border border-border bg-[var(--home-card)]';

const LINK =
  'text-[0.9375rem] font-medium text-text-muted no-underline transition-colors duration-[var(--duration-fast)] hover:text-text focus-visible:focus-ring';

const YEAR = new Date().getFullYear();

/**
 * The close of the home page, one card the full width of the page over a faint field of fine dots:
 * what Valence is with its source and its Discord, every way on beside it, and past a hairline the
 * small print with a way back to the top, and Valence's name drawn large across the foot, fading
 * away to nothing.
 */
const HomeFooter = () => {
  const isStill = useReducedMotionConfig() === true;

  return (
    <footer className="bg-[var(--home-back)] px-3 pb-3">
      <div className={`${CARD} relative isolate overflow-hidden px-7 sm:px-10`}>
        <DotField isShown className="absolute inset-0 -z-10 opacity-50" />
        <div className="grid gap-12 py-10 sm:py-12 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div className="flex flex-col gap-5">
            <span className="flex items-center gap-3 text-2xl font-semibold tracking-[-0.02em] text-text">
              <img
                src="/brand/valence-app-icon-light.png"
                width={512}
                height={512}
                alt=""
                draggable={false}
                className="size-10 select-none"
              />
              {say('common.valence')}
            </span>
            <p className="max-w-xs text-pretty text-[0.9375rem] leading-relaxed text-text-muted">
              {say('ui.siteFooter.whatValenceIs')}
            </p>
            <div className="-ms-2 flex items-center gap-1">
              <Button
                variant="ghost"
                size="lg"
                isIconOnly
                label={say('ui.siteFooter.viewTheSourceOnGitHub')}
                className="size-9"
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
                className="size-9"
                onClick={() => {
                  window.open(DISCORD_URL, '_blank', 'noopener,noreferrer');
                }}
              >
                <BrandGlyph of="discord" size={18} />
              </Button>
            </div>
          </div>

          {FOOTER_GROUPS.map((group) => (
            <nav key={group.title} aria-label={say(group.title)} className="flex flex-col gap-4">
              <p className="font-mono text-xs uppercase tracking-[0.08em] text-text-muted">
                {say(group.title)}
              </p>
              <ul className="flex flex-col gap-3">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <NavLink target={link} here="landing" InSiteLink={LandingLink} className={LINK}>
                      {say(link.label)}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-border/60 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-xs text-text-muted">
            {say('ui.siteFooter.copyright', { year: YEAR.toString() })}
            <span aria-hidden className="mx-2 text-text-muted/50">
              ·
            </span>
            {say('ui.siteFooter.madeWithBy')}{' '}
            <Link href="https://mscripps.uk" className="font-mono text-xs text-text-muted">
              {say('ui.siteFooter.marques')}
            </Link>
          </p>
          <Button
            variant="ghost"
            size="sm"
            className="w-fit font-mono text-xs"
            onClick={() => {
              (thePageScroller() ?? window).scrollTo({
                top: 0,
                behavior: isStill ? 'auto' : 'smooth',
              });
            }}
          >
            {say('ui.backToTop.backToTop')}
            <Icon of={ArrowUpIcon} size={14} />
          </Button>
        </div>
        <div className="-mx-7 sm:-mx-10">
          <DitheredWord word={say('common.valence')} />
        </div>
      </div>
    </footer>
  );
};

HomeFooter.displayName = 'HomeFooter';

export { HomeFooter };
