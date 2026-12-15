import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useReducedMotionConfig } from 'motion/react';
import {
  ArrowLeft as ArrowLeftIcon,
  ArrowRight as ArrowRightIcon,
} from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { GrainArt } from '@ValenceLanding/components/HomePage/components/HomeChangelog/components/GrainArt/GrainArt';
import { PageDots } from '@ValenceUI/PageDots';
import { StackingMark } from '@ValenceUI/StackingMark';
import { CHANGELOG } from '@ValenceLanding/content/changelog/CHANGELOG';
import { describeReleaseDate } from '@ValenceLanding/content/changelog/describeReleaseDate';

const SHOWN = 5;

const LATEST = CHANGELOG.slice(0, SHOWN);

/**
 * The latest releases, in a compact section of their own in a pale grey whichever the theme: a heading with a way to
 * every release beneath it, the dots saying which release leads the row and arrows to step through
 * them across from it, then a row of small releases that scrolls sideways. Each release is a
 * grainy picture of soft light drawn for its version, with its date over the corner, then its
 * version above its title. The dots and arrows follow the row as it is scrolled by hand.
 */
const HomeChangelog = () => {
  const isStill = useReducedMotionConfig() === true;
  const rowRef = useRef<HTMLUListElement>(null);
  const [atIndex, setAtIndex] = useState(0);

  useEffect(() => {
    const row = rowRef.current;

    if (row === null) {
      return undefined;
    }

    const follow = () => {
      const start = row.getBoundingClientRect().left;
      const isAtEnd = row.scrollLeft + row.clientWidth >= row.scrollWidth - 2;
      const cards = [...row.children];

      if (isAtEnd) {
        setAtIndex(cards.length - 1);

        return;
      }

      const nearest = cards.reduce(
        (best, card, index) => {
          const away = Math.abs(card.getBoundingClientRect().left - start);

          return away < best.away ? { index, away } : best;
        },
        { index: 0, away: Number.POSITIVE_INFINITY },
      );

      setAtIndex(nearest.index);
    };

    row.addEventListener('scroll', follow, { passive: true });

    return () => {
      row.removeEventListener('scroll', follow);
    };
  }, []);

  const goTo = (index: number) => {
    const row = rowRef.current;
    const card = row?.children[Math.min(LATEST.length - 1, Math.max(0, index))];

    if (row === null || card === undefined) {
      return;
    }

    setAtIndex(Math.min(LATEST.length - 1, Math.max(0, index)));
    row.scrollTo({
      left: card.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft,
      behavior: isStill ? 'auto' : 'smooth',
    });
  };

  return (
    <section aria-labelledby="home-changelog" className="bg-[var(--home-back)]">
      <div className="flex flex-col gap-6 overflow-hidden bg-[var(--home-light)] py-6 text-[var(--home-ink)] sm:py-8">
        <div className="flex flex-wrap items-end justify-between gap-4 px-6 sm:px-8">
          <div className="flex flex-col gap-2">
            <h2
              id="home-changelog"
              className="text-balance text-3xl font-semibold leading-[1.05] tracking-[-0.03em] sm:text-4xl"
            >
              See what’s new
            </h2>
            <Link
              to="/changelog"
              className="flex w-fit items-center gap-1.5 text-[0.9375rem] text-[var(--home-ink)]/70 no-underline hover:text-[var(--home-ink)] hover:underline focus-visible:focus-ring"
            >
              Every release of Valence, and what it brought
              <Icon of={ArrowRightIcon} size={14} />
            </Link>
          </div>

          <div className="flex items-center gap-3 [--color-border:color-mix(in_oklab,var(--home-ink)_16%,transparent)] [--color-text-muted:color-mix(in_oklab,var(--home-ink)_55%,transparent)] [--color-text:var(--home-ink)] [--surface-active:color-mix(in_oklab,var(--home-ink)_14%,transparent)] [--surface-hover:color-mix(in_oklab,var(--home-ink)_8%,transparent)]">
            <div className="px-3 py-1.5">
              <PageDots
                count={LATEST.length}
                selectedIndex={atIndex}
                onSelect={goTo}
                labels={LATEST.map((entry) => entry.version)}
                label="Releases"
                tone="page"
              />
            </div>
            <div className="flex items-center">
              <Button
                variant="ghost"
                className="text-[var(--home-ink)]"
                isIconOnly
                label="Previous release"
                disabled={atIndex === 0}
                onClick={() => {
                  goTo(atIndex - 1);
                }}
              >
                <Icon of={ArrowLeftIcon} size={16} />
              </Button>
              <Button
                variant="ghost"
                className="text-[var(--home-ink)]"
                isIconOnly
                label="Next release"
                disabled={atIndex === LATEST.length - 1}
                onClick={() => {
                  goTo(atIndex + 1);
                }}
              >
                <Icon of={ArrowRightIcon} size={16} />
              </Button>
            </div>
          </div>
        </div>

        <ul
          ref={rowRef}
          aria-label="The latest releases"
          className="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-6 px-6 [scrollbar-width:none] sm:scroll-px-8 sm:px-8 [&::-webkit-scrollbar]:hidden"
        >
          {LATEST.map((entry) => (
            <li key={entry.slug} className="w-[min(24rem,78vw)] shrink-0 snap-start list-none">
              <Link
                to="/changelog/$slug"
                params={{ slug: entry.slug }}
                className="group flex flex-col gap-3 text-[var(--home-ink)] no-underline focus-visible:focus-ring"
              >
                <div className="relative aspect-[16/9] overflow-hidden rounded-xl">
                  <GrainArt
                    seed={entry.version}
                    className="absolute inset-0 transition-transform duration-[var(--duration-slow)] ease-[var(--ease-out)] motion-safe:group-hover:scale-[1.03]"
                  />
                  <p className="absolute bottom-3 left-3 rounded-md bg-surface px-2 py-0.5 font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-text">
                    {describeReleaseDate(entry.date)}
                  </p>
                  <StackingMark className="absolute bottom-3 right-3 h-5 text-on-scrim" />
                </div>
                <div className="flex flex-col gap-1">
                  <p className="font-mono text-xs text-[var(--home-ink)]/60">{entry.version}</p>
                  <h3 className="line-clamp-2 text-pretty text-lg font-medium leading-snug tracking-[-0.01em] group-hover:underline">
                    {entry.title}
                  </h3>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

HomeChangelog.displayName = 'HomeChangelog';

export { HomeChangelog };
