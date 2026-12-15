import { Link } from '@tanstack/react-router';
import { ArrowRight as ArrowRightIcon } from '@keyline-icons/react';
import { Sparkles as SparklesIcon } from '@keyline-icons/react/fill';
import { Badge } from '@ValenceUI/Badge';
import { Icon } from '@ValenceUI/Icon';
import { DitherGradient } from '@ValenceUI/DitherGradient';
import { DITHER_STOPS } from '@ValenceUI/DitherGradient/DITHER_STOPS';
import { CHANGELOG } from '@ValenceLanding/content/changelog/CHANGELOG';

const NEWEST = CHANGELOG[0];

const EDGE_STOPS = DITHER_STOPS.slice(2);

/**
 * The strip along the top of the home page's bar saying what the newest release is called and leading to
 * its page, solid behind the words with a faint, still wash of Valence's dithered blues at either edge.
 */
const HomeReleaseStrip = () =>
  NEWEST === undefined ? null : (
    <div className="relative h-11 bg-[var(--home-back)]">
      <DitherGradient
        isShown
        isFrozen
        stops={EDGE_STOPS}
        className="absolute inset-0 opacity-40 [mask-image:linear-gradient(90deg,black,transparent_22%,transparent_78%,black)]"
      />
      <Link
        to="/changelog/$slug"
        params={{ slug: NEWEST.slug }}
        className="group relative flex h-full items-center justify-center gap-2.5 px-4 text-[0.8125rem] no-underline outline-none focus-visible:focus-ring"
      >
        <Badge
          tone="accent"
          size="sm"
          icon={SparklesIcon}
          className="shrink-0 bg-accent text-on-scrim"
        >
          {NEWEST.version}
        </Badge>
        <span className="shrink-0 font-medium text-text">New release</span>
        <span aria-hidden className="hidden text-text-muted/50 sm:inline">
          &mdash;
        </span>
        <span className="hidden min-w-0 truncate text-text-muted transition-colors duration-[var(--duration-fast)] ease-[var(--ease-out)] group-hover:text-text sm:block">
          {NEWEST.title}
        </span>
        <span className="ms-1 inline-flex shrink-0 items-center gap-1.5 font-medium text-text">
          Changelog
          <Icon
            of={ArrowRightIcon}
            size={14}
            className="transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out)] group-hover:translate-x-0.5"
          />
        </span>
      </Link>
    </div>
  );

HomeReleaseStrip.displayName = 'HomeReleaseStrip';

export { HomeReleaseStrip };
