import { cn } from '@ValenceUI/cn';
import { FilmGrain } from '@ValenceUI/FilmGrain';
import { TideGround } from '@ValenceUI/TideGround';
import type { HeroBackdropProps } from './HeroBackdrop.types';

/**
 * The light a hero on getvalence.app opens on: slow diagonal streaks of blue light, grained, running
 * up behind the bar and fading out beneath, so the page's top reads as one lit space rather than a
 * card.
 *
 * @param className - How tall it stands, where a hero wants other than the full screen.
 */
const HeroBackdrop = ({ className }: HeroBackdropProps) => (
  <div
    aria-hidden
    className={cn(
      'pointer-events-none absolute inset-x-0 top-[calc(-1*var(--site-nav,6.5rem))] -z-10 h-[calc(100svh+4rem)] overflow-hidden [mask-image:linear-gradient(to_bottom,black_78%,transparent)]',
      className,
    )}
  >
    <TideGround />
    <FilmGrain />
  </div>
);

HeroBackdrop.displayName = 'HeroBackdrop';

export { HeroBackdrop };
