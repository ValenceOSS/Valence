import { useNavigate } from '@tanstack/react-router';
import { Download as DownloadIcon } from '@keyline-icons/react';
import { VALENCE_REPOSITORY_URL } from '@ValenceCore/project/VALENCE_REPOSITORY_URL';
import { say } from '@ValenceI18n/say';
import { BrandGlyph } from '@ValenceUI/BrandGlyph';
import { Button } from '@ValenceUI/Button';
import { cn } from '@ValenceUI/cn';
import { Icon } from '@ValenceUI/Icon';
import { NavLink } from '@ValenceUI/SiteNav/NavLink';
import { LandingLink } from '@ValenceLanding/components/LandingLink/LandingLink';
import { HOME_NAV_LINKS } from './HOME_NAV_LINKS';
import type { HomeNavProps } from './HomeNav.types';

const LINK =
  'flex h-9 items-center rounded-lg px-3 text-sm font-medium text-text-muted no-underline transition-colors duration-[var(--duration-fast)] hover:bg-[var(--surface-hover)] hover:text-text focus-visible:focus-ring';

/**
 * The bar across the top of the home page, cut as a card like those beneath it: Valence's icon and
 * name leading home, the few places most people want in the middle, and the source and a way to
 * download at the far end. It fades in once asked to show, and whoever asked for stillness sees it
 * there already.
 *
 * @param isShown - Whether it has faded in.
 */
const HomeNav = ({ isShown }: HomeNavProps) => {
  const navigate = useNavigate();

  return (
    <header
      className={cn(
        'flex h-14 shrink-0 items-center justify-between gap-4 rounded-2xl border border-border bg-[var(--home-card)] ps-3 pe-2 motion-safe:transition-opacity motion-safe:delay-[300ms] motion-safe:duration-[700ms] motion-safe:ease-out',
        isShown ? 'opacity-100' : 'opacity-0 motion-reduce:opacity-100',
      )}
    >
      <LandingLink
        to="/"
        className="flex items-center gap-2.5 rounded-lg pe-2 text-[0.9375rem] font-semibold tracking-[-0.01em] text-text no-underline focus-visible:focus-ring"
      >
        <img
          src="/brand/valence-app-icon-light.png"
          width={512}
          height={512}
          alt=""
          draggable={false}
          className="size-8 select-none"
        />
        {say('common.valence')}
      </LandingLink>

      <nav aria-label={say('ui.siteFooter.navigate')} className="hidden md:block">
        <ul className="flex items-center gap-1">
          {HOME_NAV_LINKS.map((link) => (
            <li key={link.label}>
              <NavLink target={link} here="landing" InSiteLink={LandingLink} className={LINK}>
                {say(link.label)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex items-center gap-1.5">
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
          variant="confirm"
          size="lg"
          onClick={() => {
            void navigate({ to: '/downloads' });
          }}
        >
          <Icon of={DownloadIcon} size={16} />
          {say('common.download')}
        </Button>
      </div>
    </header>
  );
};

HomeNav.displayName = 'HomeNav';

export { HomeNav };
