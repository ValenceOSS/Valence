import { Children, useState } from 'react';
import type { UIEvent } from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from '@keyline-icons/react';
import { cn } from '@ValenceUI/cn';
import { RAIL } from '@ValenceUI/tokens/rail';
import {
  bounceSpring,
  groupVariants,
  revealVariants,
  stillTransition,
} from '@ValenceUI/animations/reveal';
import { usePagedScroller } from '@ValenceUI/usePagedScroller';
import { snapRowContext } from '@ValenceUI/snapRowContext';
import { FormattedNumber } from '@ValenceUI/FormattedNumber';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { Link } from '@ValenceUI/Link';
import type { RailProps } from './Rail.types';
import { say } from '@ValenceI18n/say';

const TOKENS = ['[--rail-gap:1rem] [--rail-peek:0rem]', RAIL.lane].join(' ');

const PER = {
  wide: '[--rail-per:2] sm:[--rail-per:2] md:[--rail-per:3] lg:[--rail-per:4] xl:[--rail-per:5] min-[1920px]:[--rail-per:6] min-[2560px]:[--rail-per:7] min-[3200px]:[--rail-per:8]',
  big: '[--rail-per:1] sm:[--rail-per:2] lg:[--rail-per:3] min-[1920px]:[--rail-per:4] min-[2560px]:[--rail-per:5] min-[3200px]:[--rail-per:6]',
  portrait:
    '[--rail-per:3] @md:[--rail-per:4] @2xl:[--rail-per:5] @4xl:[--rail-per:7] @6xl:[--rail-per:9] @[120rem]:[--rail-per:11] @[160rem]:[--rail-per:13] @[200rem]:[--rail-per:16]',
  compact:
    '[--rail-per:4] @md:[--rail-per:6] @2xl:[--rail-per:8] @4xl:[--rail-per:11] @6xl:[--rail-per:14] @[120rem]:[--rail-per:17] @[160rem]:[--rail-per:21] @[200rem]:[--rail-per:25]',
  large:
    '[--rail-per:2] @md:[--rail-per:3] @2xl:[--rail-per:4] @4xl:[--rail-per:5] @5xl:[--rail-per:6] @6xl:[--rail-per:7] @[90rem]:[--rail-per:8] @[120rem]:[--rail-per:11] @[160rem]:[--rail-per:15] @[200rem]:[--rail-per:19]',
  poster:
    '[--rail-per:3] sm:[--rail-per:4] md:[--rail-per:5] lg:[--rail-per:6] xl:[--rail-per:8] 2xl:[--rail-per:9] min-[1920px]:[--rail-per:10] min-[2560px]:[--rail-per:12] min-[3200px]:[--rail-per:14]',
  banner:
    '[--rail-per:1] @xl:[--rail-per:2] @4xl:[--rail-per:3] @6xl:[--rail-per:4] @[110rem]:[--rail-per:5]',
  library:
    '[--rail-per:2] sm:[--rail-per:3] md:[--rail-per:4] lg:[--rail-per:5] xl:[--rail-per:7] 2xl:[--rail-per:8] min-[1920px]:[--rail-per:9] min-[2560px]:[--rail-per:11] min-[3200px]:[--rail-per:13]',
} as const;

const FITTED = [
  '[&>*]:w-[calc((100%-var(--rail-peek)-(var(--rail-per)-1)*var(--rail-gap))/var(--rail-per))]',
  '[&>*]:shrink-0 [&>*]:snap-start',
].join(' ');

const LANE = 'px-[var(--rail-lane)] scroll-px-[var(--rail-lane)]';

const VIEWED = { once: true, amount: 0.15 } as const;

const BATCH = 24;

const LEAD_SCREENS = 2;

/**
 * One titled row of a library, scrolling sideways rather than wrapping, which is how a shelf is
 * read: along, not down. The title can lead somewhere when there is more than the row shows, and
 * the caller can hang a control off the right of it.
 *
 * As many whole cards as fit, filling the row from one gutter to the other. Nothing is ever cut down
 * the middle: a page turn moves by whole cards — see `usePagedScroller`.
 *
 * The row turns by a pair of arrows in its header, beside whatever the caller hangs there, rather
 * than by controls laid over the cards. Arrows over the artwork had to stand on the hanging card to
 * be reachable, which meant a lane held open for them, a darkened edge, and a card beneath that must
 * not light up; in the header none of that is needed and the cards are only ever cards.
 *
 * The header stands above the row, whose own vertical padding reaches up into it so that a card can lift
 * without being clipped; without that the lower half of an arrow would be the row's and not the arrow's.
 *
 * They turn by whole cards, land on whole cards, and dim at either end rather than disappearing so
 * the header does not shift as the row is turned. The row can be swiped as well, by a finger or a
 * trackpad, and wherever a swipe lets go it settles against the start of a whole card, so it lines
 * up with the page's gutter as the arrows do.
 *
 * @param title - What the row holds.
 * @param children - The cards in it.
 * @param count - How many there are, drawn beside the title, where a row wants that said outright
 *   rather than left to be counted.
 * @param about - One line under the title saying what the row is and why it is there.
 * @param tag - A small label beside the title, such as where the row's cards come from.
 * @param action - A control for the right of the title bar, such as a way to see everything.
 * @param cards - How large each card stands, and so how many fit to a row: film artwork lying
 *   flat, the same drawn bigger with fewer to a row, or one of the upright and square shapes.
 * @param onOpenTitle - Told when the title was pressed, where the row leads somewhere fuller.
 * @param titleHref - The address the title leads to, which makes it a link that can also be opened in
 *   a tab of its own; told to `onOpenTitle` when it is simply clicked.
 * @param hasArrows - Whether the row is laid out in step with the page's gutters. A row inside a dialog
 *   sits within the dialog's own padding, and holding a page's gutter open there reads as a stray margin.
 * @param turns - Whether the row is turned by arrows beside its title, or by a dot for each page under
 *   it, each going straight to its page.
 * @param arrowSize - How large its arrows are; a page of smaller rows, as music's, wants them small.
 * @param isTitleHidden - Whether the title is left to be read aloud only, for a row whose cards say
 *   what it is by themselves.
 * @param look - Whether the row is headed as a title of its own, or as one section of a panel, in the
 *   small capitals such a panel's other sections wear.
 * @param className - Extra classes for the caller's own layout.
 *
 * The heading springs in first and the cards follow it one by one, the first time the row comes into
 * view — a row further down the page lands as it is scrolled to, and never again after that. A card
 * that joins the row after it has landed, as a scan adds titles to a page somebody is looking at,
 * arrives by itself: the row holds on to having landed rather than telling only the cards it had then.
 *
 * A long row draws its first cards and the rest a batch at a time as it is turned towards them, so
 * a shelf of hundreds costs what the few screens of it anybody looks at cost.

 */
const Rail = ({
  title,
  children,
  count,
  about,
  tag,
  action,
  onOpenTitle,
  titleHref,
  sizesCards = false,
  cards = 'wide',
  hasArrows = true,
  turns = 'arrows',
  arrowSize = 'lg',
  isTitleHidden = false,
  look = 'title',
  className,
}: RailProps) => {
  const every = Children.toArray(children);
  const leadsOn = (
    <Icon
      of={ChevronRightIcon}
      size={20}
      tone="muted"
      className="transition-transform group-hover/title:translate-x-0.5"
    />
  );
  const [drawn, setDrawn] = useState(BATCH);
  const shown = every.length > drawn ? every.slice(0, drawn) : every;
  const { trackRef, pages, isAtStart, isAtEnd, measure, scrollTo } =
    usePagedScroller<HTMLUListElement>(shown.length);
  const onTrackScroll = (event: UIEvent<HTMLUListElement>) => {
    measure();

    const track = event.currentTarget;
    const left = track.scrollWidth - track.scrollLeft - track.clientWidth;

    if (drawn < every.length && left < track.clientWidth * LEAD_SCREENS) {
      setDrawn((now) => now + BATCH);
    }
  };

  const hasPages = pages.count > 1;
  const prefersReducedMotion = useReducedMotionConfig();
  const [hasArrived, setHasArrived] = useState(false);

  return (
    <section
      className={cn(
        'group/rail flex flex-col gap-3',
        sizesCards ? cn('@container', TOKENS) : '',
        className,
      )}
      aria-label={title}
    >
      <motion.header
        variants={revealVariants(prefersReducedMotion)}
        initial="hidden"
        whileInView="shown"
        viewport={VIEWED}
        transition={prefersReducedMotion === true ? stillTransition : bounceSpring}
        className={cn(
          'relative z-10 flex items-end justify-between gap-4',
          sizesCards ? (hasArrows ? 'px-[var(--rail-lane)]' : '') : 'px-1',
          isTitleHidden ? 'sr-only' : '',
        )}
      >
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              className={cn(
                'flex items-baseline gap-2',
                look === 'section' ? RAIL.sectionTitle : RAIL.title,
              )}
            >
              {onOpenTitle === undefined ? (
                title
              ) : titleHref === undefined ? (
                <Button
                  variant="heading"
                  size="none"
                  onClick={onOpenTitle}
                  className="group/title inline-flex items-center gap-1 text-start"
                >
                  {title}
                  {leadsOn}
                </Button>
              ) : (
                <Link
                  href={titleHref}
                  look="bare"
                  onNavigate={onOpenTitle}
                  className="group/title inline-flex items-center gap-1 rounded-sm text-start"
                >
                  {title}
                  {leadsOn}
                </Link>
              )}

              {count === undefined ? null : (
                <>
                  {' '}
                  <FormattedNumber
                    value={count}
                    className="text-sm font-normal text-text-muted/70"
                  />
                </>
              )}
            </h2>
            {tag === undefined ? null : (
              <span className="self-center rounded-full border border-border px-2 py-0.5 text-xs font-medium tracking-normal text-text-muted">
                {tag}
              </span>
            )}
          </div>

          {about === undefined ? null : <p className="text-sm text-text-muted">{about}</p>}
        </div>

        <div className="flex items-center gap-2">
          {action}

          {!hasPages || turns === 'dots' ? null : (
            <span className="flex items-center">
              <Button
                variant="glass"
                size={arrowSize}
                isIconOnly
                joins="next"
                label={say('ui.rail.backAPageOfTitle', { title })}
                hasTooltip={false}
                disabled={isAtStart}
                onClick={() => {
                  scrollTo(pages.at - 1);
                }}
              >
                <Icon of={ChevronLeftIcon} size={arrowSize === 'sm' ? 14 : 18} />
              </Button>

              <Button
                variant="glass"
                size={arrowSize}
                isIconOnly
                joins="previous"
                label={say('ui.rail.forwardAPageOfTitle', { title })}
                hasTooltip={false}
                disabled={isAtEnd}
                onClick={() => {
                  scrollTo(pages.at + 1);
                }}
              >
                <Icon of={ChevronRightIcon} size={arrowSize === 'sm' ? 14 : 18} />
              </Button>
            </span>
          )}
        </div>
      </motion.header>

      <div className="relative">
        <motion.ul
          ref={trackRef}
          onScroll={onTrackScroll}
          variants={groupVariants}
          initial="hidden"
          animate={hasArrived ? 'shown' : 'hidden'}
          onViewportEnter={() => {
            setHasArrived(true);
          }}
          viewport={VIEWED}
          className={cn(
            'valence-rail -my-6 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth py-6',
            sizesCards ? cn(FITTED, PER[cards], hasArrows ? LANE : '') : 'scroll-p-1 px-1',
          )}
        >
          <snapRowContext.Provider value={true}>{shown}</snapRowContext.Provider>
        </motion.ul>
      </div>

      {!hasPages || turns !== 'dots' ? null : (
        <div className="flex justify-center gap-1.5">
          {Array.from({ length: pages.count }, (_, page) => (
            <Button
              key={page}
              variant="bare"
              size="none"
              hasTooltip={false}
              label={say('ui.rail.pageOfTitle', {
                page: (page + 1).toString(),
                title,
              })}
              aria-current={page === pages.at}
              className={cn(
                'h-1.5 rounded-full bg-text transition-[width,opacity] duration-300',
                page === pages.at ? 'w-6 opacity-90' : 'w-1.5 opacity-30 hover:opacity-60',
              )}
              onClick={() => {
                scrollTo(page);
              }}
            />
          ))}
        </div>
      )}
    </section>
  );
};

Rail.displayName = 'Rail';

export { Rail };
