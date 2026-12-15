import { useRef } from 'react';
import { cn } from '@ValenceUI/cn';
import { FRAME } from '@ValenceUI/tokens/FRAME';
import { RAIL } from '@ValenceUI/tokens/rail';
import { ScrollFade } from '@ValenceUI/ScrollFade';
import { useWheelInto } from '@ValenceScreens/navigation/useWheelInto';
import type { PageCardProps } from './PageCard.types';

/**
 * A section drawn as one card rising from the foot of the window, in the frame the search sheet
 * stands in: a raised heading that stays put, and beneath it the page itself, which scrolls inside
 * the card and fades under the heading. A wheel anywhere on the page scrolls it, so it reads as one
 * page however the pointer lies. The card stops short of the player bar where one is showing.
 *
 * The page's own lane is set on the card, so rails inside run to its edges and everything else
 * steps in by the same amount.
 *
 * @param header - What stays at the top: the page's title and whatever narrows or acts on it.
 * @param children - The page.
 */
const PageCard = ({ header, children }: PageCardProps) => {
  const holder = useRef<HTMLDivElement>(null);

  useWheelInto(holder);

  return (
    <div
      ref={holder}
      className="flex h-[calc(100%-var(--music-bar-room,0px))] min-h-[28rem] flex-col pt-2 sm:pt-3"
    >
      <div
        className={cn(
          'flex min-h-0 flex-1 flex-col overflow-hidden',
          FRAME.shell,
          FRAME.risingShell,
        )}
      >
        <div className={cn(FRAME.face, FRAME.risingFace, RAIL.lane)}>
          <header
            className={cn(
              RAIL.inset,
              'valence-rise relative z-10 flex shrink-0 flex-col gap-4 border-b border-[var(--card-face-line)] bg-[var(--card-face)] py-6 shadow-[var(--shadow-raised)]',
            )}
          >
            {header}
          </header>

          <ScrollFade className="flex-1 rounded-none bg-[var(--frame-back)]">
            <div className="flex flex-col gap-6 pt-5 pb-8">{children}</div>
          </ScrollFade>
        </div>
      </div>
    </div>
  );
};

PageCard.displayName = 'PageCard';

export { PageCard };
