import { Link } from "@tanstack/react-router";
import { ArrowRight as ArrowRightIcon } from "@keyline-icons/react";
import { Sparkles as SparklesIcon } from "@keyline-icons/react/fill";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { DitherGradient } from "@ValenceLabs/core/components/DitherGradient/DitherGradient";
import { DITHER_STOPS } from "@ValenceLabs/core/components/DitherGradient/DITHER_STOPS";
import { cn } from "@ValenceLabs/core/functions/cn";
import { ON_DARK } from "@ValenceLabs/screens/site/ON_DARK";
import { CHANGELOG } from "@ValenceLanding/content/changelog/CHANGELOG";

const NEWEST = CHANGELOG[0];

const EDGE_STOPS = DITHER_STOPS.slice(2);

/**
 * The strip along the top of the home page's bar saying what the newest release is called and leading to
 * its page, solid behind the words with a faint, still wash of Valence's dithered blues at either edge.
 * A phone has room only for the release's number and what it is called, on a plain ground.
 */
const HomeReleaseStrip = () =>
  NEWEST === undefined ? null : (
    <div className="relative h-full bg-[var(--home-back)]">
      <DitherGradient
        isShown
        isFrozen
        stops={EDGE_STOPS}
        className="absolute inset-0 opacity-40 max-sm:hidden [mask-image:linear-gradient(90deg,black,transparent_22%,transparent_78%,black)]"
      />
      <Link
        to="/changelog/$slug"
        params={{ slug: NEWEST.slug }}
        className="group relative flex h-full items-center justify-center gap-2.5 px-4 text-[0.8125rem] no-underline focus-visible:[outline:var(--focus-ring)]"
      >
        <Badge
          tone="accent"
          size="sm"
          icon={SparklesIcon}
          className={cn(ON_DARK, "shrink-0 bg-accent text-text")}
        >
          {NEWEST.version}
        </Badge>
        <span className="shrink-0 font-medium text-text max-sm:sr-only">New release</span>
        <span aria-hidden className="hidden text-muted/50 sm:inline">
          &mdash;
        </span>
        <span className="min-w-0 truncate text-muted transition-colors duration-150 ease-out group-hover:text-text max-sm:font-medium max-sm:text-text">
          {NEWEST.title}
        </span>
        <span className="ms-1 inline-flex shrink-0 items-center gap-1.5 font-medium text-text">
          <span className="max-sm:sr-only">Changelog</span>
          <Icon
            of={ArrowRightIcon}
            size={14}
            className="transition-transform duration-150 ease-out group-hover:translate-x-0.5"
          />
        </span>
      </Link>
    </div>
  );

HomeReleaseStrip.displayName = "HomeReleaseStrip";

export { HomeReleaseStrip };
