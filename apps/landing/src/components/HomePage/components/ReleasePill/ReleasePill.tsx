import { Link } from '@tanstack/react-router';
import { ArrowRight as ArrowRightIcon } from '@keyline-icons/react';
import { Sparkles as SparklesIcon } from '@keyline-icons/react/fill';
import { Icon } from '@ValenceUI/Icon';
import { CHANGELOG } from '@ValenceLanding/content/changelog/CHANGELOG';

const NEWEST = CHANGELOG[0];

/**
 * A slim rounded pill naming the newest release by its version and what it brought, cut short where
 * it runs out of room, and leading to its page, for the corner of the home page's first card.
 */
const ReleasePill = () =>
  NEWEST === undefined ? null : (
    <Link
      to="/changelog/$slug"
      params={{ slug: NEWEST.slug }}
      className="group inline-flex h-7 w-fit max-w-full items-center gap-2 rounded-full border border-[var(--surface-line)] bg-[var(--surface-hover)] ps-0.5 pe-3 text-xs no-underline outline-none transition-colors duration-[var(--duration-fast)] ease-[var(--ease-out)] hover:bg-[var(--surface-active)] focus-visible:focus-ring"
    >
      <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-[var(--surface-active)] px-2 font-medium tabular-nums text-text">
        {NEWEST.version}
        <Icon of={SparklesIcon} size={11} className="text-text-muted" />
      </span>
      <span className="shrink-0 font-medium text-text">New release</span>
      <span aria-hidden className="shrink-0 text-text-muted/50">
        &mdash;
      </span>
      <span className="min-w-0 truncate text-text-muted transition-colors duration-[var(--duration-fast)] ease-[var(--ease-out)] group-hover:text-text">
        {NEWEST.title}
      </span>
      <Icon
        of={ArrowRightIcon}
        size={12}
        className="shrink-0 text-text-muted transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out)] group-hover:translate-x-0.5"
      />
    </Link>
  );

ReleasePill.displayName = 'ReleasePill';

export { ReleasePill };
