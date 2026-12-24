import { useState } from 'react';
import type { FocusEvent } from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import { cn } from '@ValenceUI/cn';
import { hasFinePointer } from '@ValenceUI/hasFinePointer';
import { Badge } from '@ValenceUI/Badge';
import { Check as CheckIcon } from '@keyline-icons/react';
import { Icon } from '@ValenceUI/Icon';
import { Tooltip } from '@ValenceUI/Tooltip';
import { OriginMark } from '@ValenceUI/OriginMark';
import { CountMark } from '@ValenceUI/CountMark';
import { CardStatus } from './components/CardStatus/CardStatus';
import { MonogramArt } from '@ValenceUI/MonogramArt';
import { revealTransition } from '@ValenceUI/animations/reveal';
import { CARD_HOVER, CARD_PRESS } from '@ValenceUI/animations/motion';
import { WatchedBar } from '@ValenceUI/WatchedBar';
import { Link } from '@ValenceUI/Link';
import type { MediaCardProps, MediaCardShape } from './MediaCard.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const METER_TONES = {
  busy: ['bg-busy/25', 'bg-busy'],
  accent: ['bg-accent/25', 'bg-accent'],
  success: ['bg-success/25', 'bg-success'],
  highlight: ['bg-highlight/25', 'bg-highlight'],
  danger: ['bg-danger/25', 'bg-danger'],
  quiet: ['bg-on-scrim/20', 'bg-on-scrim/50'],
  gap: ['bg-on-scrim/20', 'bg-success'],
} as const;

const SHAPE_CLASSES: Record<MediaCardShape, string> = {
  poster: 'aspect-[2/3]',
  wide: 'aspect-video',
  book: 'aspect-[2/3]',
  square: 'aspect-square',
};

const MOST_MARKS = 3;

/**
 * One thing in a library, drawn as artwork with its name beneath. Carries how far through it
 * somebody is as a bar across the foot, and takes its shape from what it holds — a poster stands
 * upright, a still lies flat. The whole card is the press target rather than the title alone.
 *
 * @param title - What the thing is called.
 * @param eyebrow - A line above the title, such as which episode this is.
 * @param subtitle - A line beneath it, such as the year or the length.
 * @param badges - Short facts to show over the artwork, such as the format, each plain or, where it
 *   is a status, in the tone the status is drawn in everywhere else. A plain one can carry what it
 *   means in full, shown on hover and read out in its place, such as the series a "#2" is of.
 * @param overlay - Something of the caller's own laid over the top left of the artwork, which lifts
 *   with the card, such as who asked for it.
 * @param corner - A mark in the top right corner of the artwork, for one fact that is better shown as an
 *   icon than said, such as that it is already in the library.
 * @param origin - Where the thing comes from, where that is another server, or this one among others
 *   that have it too: its initial in its colour, in the bottom left corner of the artwork, named on
 *   hover. Nothing is drawn for this server's own alone.
 * @param alsoFrom - The other servers that have it too, each drawn as its own mark beside the first,
 *   overlapping, where the thing is one title several servers have; past three, the first two and
 *   how many more.
 * @param status - Where the thing stands, such as a request downloading, as a badge in its tone in
 *   the bottom left corner of the artwork, beside where it comes from; or, where the page explains
 *   its colours elsewhere, as only its mark in its colour, said in full on hover and while the card has
 *   keyboard focus, with a count beside it where one is worth seeing at a glance.
 * @param count - A number to show in the top right corner of the artwork, such as how many episodes
 *   are left to watch; nothing is drawn for none.
 * @param countLabel - What the number means, read out and shown on hover.
 * @param imageUrl - The artwork, where any has been fetched. Where it will not load, the card falls
 *   back to the placeholder a card without artwork shows, rather than a broken image.
 * @param logoUrl - The title's logo, drawn over the bottom left of wide artwork as Home's cards draw
 *   it, and left out where it cannot be read.
 * @param shape - Whether the artwork stands upright, lies flat, or is a book's cover, which is drawn as
 *   the book itself, standing turned a little to show its pages and swinging round to face you when
 *   pointed at.
 * @param emphasis - How much the card should draw the eye.
 * @param watchedFraction - How far through it this viewer is, drawn as a bar, and as a tick in the
 *   corner once it is all of it.
 * @param onSelect - Told when the card was pressed.
 * @param href - Where the card goes, which makes it a link that can be middle-clicked or opened in
 *   a new tab; a plain click still goes through onSelect.
 * @param isStill - Whether to hold the card still rather than letting it lift or its picture zoom
 *   under a pointer.
 * @param fitsWhole - Whether to show the whole picture rather than fill the card with it, over a
 *   blur of itself — a tall book cover on a square card.
 * @param className - Extra classes for the caller's own layout.
 */
const MediaCard = ({
  title,
  eyebrow,
  subtitle,
  badges = [],
  overlay,
  corner,
  origin,
  alsoFrom = [],
  status,
  count,
  countLabel,
  imageUrl,
  logoUrl,
  shape = 'poster',
  emphasis = 'standard',
  watchedFraction,
  meter,
  onSelect,
  href,
  isStill = false,
  fitsWhole = false,
  className,
}: MediaCardProps) => {
  const marks = [...(origin === undefined ? [] : [origin]), ...alsoFrom].filter(
    (mark, at, every) => every.findIndex((other) => other.label === mark.label) === at,
  );
  const drawnMarks = marks.length > MOST_MARKS ? marks.slice(0, MOST_MARKS - 1) : marks;
  const marksLeftOut = marks.length - drawnMarks.length;
  const prefersReducedMotion = useReducedMotionConfig();
  const isLead = emphasis === 'lead';
  const isBook = shape === 'book';
  const [canHover] = useState(hasFinePointer);
  const [isLogoMissing, setIsLogoMissing] = useState(false);
  const [missingImageUrl, setMissingImageUrl] = useState<string | null>(null);
  const [isKeyboardFocused, setIsKeyboardFocused] = useState(false);
  const focusProps = {
    onFocus: (event: FocusEvent<HTMLElement>) => {
      setIsKeyboardFocused(event.currentTarget.matches(':focus-visible'));
    },
    onBlur: () => {
      setIsKeyboardFocused(false);
    },
  };
  const showsImage = imageUrl !== undefined && missingImageUrl !== imageUrl;

  const motionProps = {
    ...(prefersReducedMotion === true || isStill
      ? {}
      : {
          ...(canHover && !isBook ? { whileHover: CARD_HOVER } : {}),
          whileTap: CARD_PRESS,
        }),
    transition: revealTransition(prefersReducedMotion),
  };
  const face = cn(
    'group flex w-full flex-col gap-3 rounded-md text-start outline-none',
    isBook ? 'valence-book-card' : '',
    'focus-visible:focus-ring',
    className,
  );
  const body = (
    <>
      <span className={isBook ? 'valence-book' : 'contents'}>
        <span className={isBook ? 'valence-book__body' : 'contents'}>
          {isBook ? <span aria-hidden className="valence-book__back" /> : null}
          {isBook ? <span aria-hidden className="valence-book__pages" /> : null}
          <span
            className={cn(
              'relative block overflow-hidden bg-card',
              'shadow-[var(--shadow-artwork)] ring-1 ring-line',
              'transition-shadow duration-[var(--duration-base)] ease-[var(--ease-out)]',
              isStill
                ? ''
                : 'motion-reduce:transition-none hover-hover:group-hover:shadow-[var(--shadow-artwork-raised)]',
              isBook ? 'valence-book__cover rounded-s-[3px] rounded-e-md' : 'rounded-md',
              SHAPE_CLASSES[shape],
            )}
          >
            {!showsImage ? (
              <MonogramArt title={title} />
            ) : (
              <>
                {fitsWhole ? (
                  <img
                    src={imageUrl}
                    alt=""
                    aria-hidden
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-xl"
                  />
                ) : null}
                <img
                  src={imageUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  onError={() => {
                    setMissingImageUrl(imageUrl);
                  }}
                  className={cn(
                    'relative h-full w-full',
                    fitsWhole ? 'object-contain drop-shadow-lg' : 'object-cover',
                    isBook || isStill
                      ? ''
                      : 'transition-transform duration-[var(--duration-base)] ease-[var(--ease-out)] motion-reduce:transition-none hover-hover:group-hover:scale-[1.04]',
                  )}
                />
              </>
            )}

            {isBook ? <span aria-hidden className="valence-book__spine" /> : null}

            <span className="absolute inset-0 bg-linear-to-t from-shade/80 via-shade/10 to-transparent opacity-70 transition-opacity duration-[var(--duration-base)] ease-[var(--ease-out)] motion-reduce:transition-none hover-hover:group-hover:opacity-90" />

            {badges.length === 0 ? null : (
              <span className="absolute start-3 top-3 flex flex-wrap gap-1.5">
                {badges.map((badge) =>
                  typeof badge === 'string' ? (
                    <Badge key={badge} tone="solid">
                      {badge}
                    </Badge>
                  ) : 'hint' in badge ? (
                    <Tooltip key={badge.label} label={badge.hint}>
                      <span role="img" aria-label={badge.hint} className="inline-flex">
                        <Badge tone="solid">{badge.label}</Badge>
                      </span>
                    </Tooltip>
                  ) : (
                    <CardStatus key={badge.label} status={badge} />
                  ),
                )}
              </span>
            )}

            {logoUrl === undefined || isLogoMissing ? null : (
              <img
                src={logoUrl}
                alt=""
                loading="lazy"
                decoding="async"
                draggable={false}
                className="absolute bottom-[14%] start-[6%] max-h-[40%] max-w-[55%] object-contain object-left-bottom drop-shadow-lg"
                onError={() => {
                  setIsLogoMissing(true);
                }}
              />
            )}

            {overlay === undefined ? null : (
              <span className="pointer-events-none absolute start-2.5 top-2.5 flex max-w-[calc(100%-1.25rem)]">
                {overlay}
              </span>
            )}

            {count === undefined || count <= 0 || corner !== undefined ? null : (
              <span className="absolute end-0 top-0">
                <Tooltip label={countLabel ?? count.toString()}>
                  <span
                    role="img"
                    aria-label={countLabel ?? count.toString()}
                    className="flex items-center justify-center rounded-es-lg bg-on-scrim px-3 py-1 text-xs font-bold tabular-nums text-shade"
                  >
                    {count > 99 ? '99+' : count.toString()}
                  </span>
                </Tooltip>
              </span>
            )}

            {corner === undefined ? null : (
              <span className="absolute end-3 top-3">
                <Tooltip label={corner.label}>
                  <span
                    role="img"
                    aria-label={corner.label}
                    className="flex size-7 items-center justify-center rounded-full bg-success text-surface"
                  >
                    <Icon of={corner.icon} size={16} />
                  </span>
                </Tooltip>
              </span>
            )}

            {marks.length === 0 && status === undefined ? null : (
              <span className="absolute bottom-3 start-3 flex items-center gap-2">
                {marks.length === 0 ? null : (
                  <span className="flex -space-x-2">
                    {drawnMarks.map((mark) => (
                      <OriginMark key={mark.label} {...mark} />
                    ))}
                    {marksLeftOut === 0 ? null : (
                      <CountMark
                        count={marksLeftOut}
                        label={sayCount('ui.mediaCard.countMoreServersHaveIt', marksLeftOut)}
                        className="ring-2 ring-shade"
                      />
                    )}
                  </span>
                )}

                {status === undefined ? null : (
                  <CardStatus status={status} isOpen={isKeyboardFocused} />
                )}
              </span>
            )}

            {watchedFraction === undefined || watchedFraction < 1 ? null : (
              <span className="absolute bottom-3 end-3">
                <Tooltip label={say('common.watched')}>
                  <span
                    role="img"
                    aria-label={say('common.watched')}
                    className="flex size-6 items-center justify-center rounded-full bg-success text-surface"
                  >
                    <Icon of={CheckIcon} size={14} />
                  </span>
                </Tooltip>
              </span>
            )}

            {meter === undefined ? null : (
              <Tooltip label={meter.label} delayMilliseconds={150}>
                <span
                  role="img"
                  aria-label={meter.label}
                  className="group/meter absolute inset-x-0 bottom-0 flex h-4 items-end"
                >
                  <span
                    className={cn(
                      'block h-1.5 w-full transition-[height] duration-[var(--duration-fast)] ease-[var(--ease-out)] group-hover/meter:h-2',
                      METER_TONES[meter.tone][0],
                    )}
                  >
                    <span
                      className={cn('block h-full', METER_TONES[meter.tone][1])}
                      style={{
                        width: `${(Math.min(Math.max(meter.fraction, 0), 1) * 100).toString()}%`,
                      }}
                    />
                  </span>
                </span>
              </Tooltip>
            )}

            {isLead ? (
              <span className="absolute inset-x-4 bottom-4 flex flex-col gap-1">
                {eyebrow === undefined ? null : (
                  <span className="text-[0.65rem] font-medium text-on-scrim/60">{eyebrow}</span>
                )}

                <span className="text-2xl font-semibold leading-tight tracking-tight text-on-scrim sm:text-3xl">
                  {title}
                </span>
                <span className="font-body text-xs text-on-scrim/70">{subtitle}</span>
              </span>
            ) : null}
          </span>
        </span>
      </span>

      {watchedFraction === undefined || watchedFraction <= 0 || watchedFraction >= 1 ? null : (
        <WatchedBar watched={watchedFraction} className="-mt-1" />
      )}

      {isLead ? null : (
        <span className="flex flex-col gap-0.5 px-0.5">
          {eyebrow === undefined ? null : (
            <span className="line-clamp-1 text-[0.65rem] font-medium text-text-muted">
              {eyebrow}
            </span>
          )}

          <span className="line-clamp-1 text-sm font-medium text-text">{title}</span>
          <span className="line-clamp-1 font-body text-xs text-text-muted">{subtitle}</span>
        </span>
      )}
    </>
  );

  if (href !== undefined) {
    return (
      <Link
        href={href}
        look="bare"
        onNavigate={onSelect}
        {...focusProps}
        className="block w-full rounded-md"
      >
        <motion.span {...motionProps} className={cn(face, 'focus-visible:outline-none')}>
          {body}
        </motion.span>
      </Link>
    );
  }

  return (
    <motion.button
      type="button"
      onClick={onSelect}
      {...focusProps}
      {...motionProps}
      className={face}
    >
      {body}
    </motion.button>
  );
};

MediaCard.displayName = 'MediaCard';

export { MediaCard };
